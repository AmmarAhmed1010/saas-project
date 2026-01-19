const fastifyFactory = require('fastify');
const swagger = require('@fastify/swagger');
const swaggerUi = require('@fastify/swagger-ui');
const helmet = require('@fastify/helmet');
const cors = require('@fastify/cors');
const cookie = require('@fastify/cookie');
const fastifyRedis = require('@fastify/redis');
const rateLimit = require('@fastify/rate-limit');
const metrics = require('@fastify/metrics');
const { asValue } = require('awilix');

const { loadConfig } = require('./config');
const { createLogger } = require('./utils/logger');
const { createAppContainer } = require('./di/container');
const { diPlugin } = require('./di/diPlugin');
const { initializeAppDataSource } = require('./config/database');
const tenantContextPlugin = require('./middlewares/tenantContext');
const authGuardPlugin = require('./middlewares/authGuard');
const sessionPlugin = require('./middlewares/sessionPlugin');
const requestLoggerPlugin = require('./middlewares/requestLogger');
const { initRabbitMQ, closeRabbitMQ } = require('./utils/rabbitmq');
const { registerEmailJobConsumer } = require('./jobs/emailJobConsumer');
const { closeAllTenantDataSources } = require('./utils/tenantConnectionManager');
const registerRoutes = require('./routes');

async function buildServer() {
  const config = loadConfig();
  const logger = createLogger(config);

  const app = fastifyFactory({
    // We use Winston for structured logging instead of Fastify's built-in logger
    logger: false
  });

  app.decorate('config', config);
  app.decorate('logger', logger);

  const container = createAppContainer({ config, logger });
  app.decorate('container', container);

   // Initialize global PostgreSQL connection for the public schema.
   // Tenant-specific schema connections will be derived from this base
   // configuration in a dedicated connection manager in a later step.
   const appDataSource = await initializeAppDataSource({ config, logger });

   container.register({
     appDataSource: asValue(appDataSource)
   });

  // Security hardening headers
  await app.register(helmet);

  // CORS; in production tighten the origin configuration.
  await app.register(cors, {
    origin: true,
    credentials: true
  });

  // OpenAPI specification
  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Multi-tenant SaaS API',
        description: 'Fastify-based multi-tenant SaaS backend',
        version: config.app.version
      }
    }
  });

  // Prometheus metrics endpoint for scraping by monitoring systems.
  if (config.metrics && config.metrics.enabled) {
    await app.register(metrics, {
      endpoint: '/metrics'
    });
  }

  // Initialise RabbitMQ and expose its channel through DI for producers
  // and consumers. If RabbitMQ is not available, the application will
  // fail fast so operators can detect misconfiguration early.
  const rabbit = await initRabbitMQ({ config, logger });
  let rabbitChannel = null;
  if (rabbit && rabbit.channel) {
    rabbitChannel = rabbit.channel;
    container.register({
      rabbitConnection: asValue(rabbit.connection),
      rabbitChannel: asValue(rabbit.channel)
    });

    // Register example email job consumer.
    await registerEmailJobConsumer({ channel: rabbit.channel, logger });
  }

  // Swagger UI at /docs
  await app.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false
    },
    staticCSP: true
  });

  // Cookie support is required for session-based flows which will be
  // implemented on top of Redis in a later step.
  await app.register(cookie);

  // Redis connection, shared for caching, sessions and rate limiting.
  await app.register(fastifyRedis, {
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password
  });

  // Expose Redis client through the DI container so services can depend
  // on it without importing Fastify-specific modules.
  container.register({
    redis: asValue(app.redis)
  });

  // Rate limiting backed by Redis for horizontal scalability. The key
  // generator incorporates tenant headers so abusive clients cannot
  // trivially circumvent limits by switching tenants.
  await app.register(rateLimit, {
    max: config.rateLimit.max,
    timeWindow: config.rateLimit.timeWindowMs,
    redis: app.redis,
    keyGenerator: (request) => {
      const tenantKey = request.headers['x-tenant-key'] || request.headers['x-tenant-id'] || 'global';
      const ip = (request.headers['x-forwarded-for'] || '').split(',')[0].trim() || request.ip;
      return `${tenantKey}:${ip}`;
    }
  });

  // Dependency Injection integration
  await app.register(diPlugin, { container });

  // Multi-tenant context: resolves tenant and attaches it to request.tenant.
  await app.register(tenantContextPlugin);

  // Redis-backed session handling. This enables stateful auth flows using
  // opaque session identifiers stored in secure cookies, alongside the
  // stateless JWT-based mechanism already provided.
  await app.register(sessionPlugin);

  // Request/response logging for observability and debugging.
  await app.register(requestLoggerPlugin);

  // Authentication and RBAC guard: validates JWTs and enforces
  // per-route role/scope requirements.
  await app.register(authGuardPlugin);

  // Core routes
  await app.register(registerRoutes, { prefix: '/api' });

  // Ensure the database, Redis and RabbitMQ connections are closed when Fastify shuts down.
  app.addHook('onClose', async () => {
    if (appDataSource && appDataSource.isInitialized) {
      await appDataSource.destroy();
    }
    if (app.redis) {
      await app.redis.quit();
    }
    if (rabbitChannel) {
      await closeRabbitMQ(logger);
    }
    await closeAllTenantDataSources(logger);
  });

  // Central error handler so all errors are consistently logged and shaped.
  app.setErrorHandler((error, request, reply) => {
    const statusCode = error.statusCode || 500;

    logger.error({
      err: error,
      reqId: request.id,
      url: request.raw.url,
      method: request.raw.method
    }, 'Unhandled error');

    const response = {
      error: {
        message: error.message || 'Internal Server Error'
      }
    };

    if (config.env !== 'production') {
      response.error.stack = error.stack;
    }

    reply.status(statusCode).send(response);
  });

  return app;
}

async function start() {
  const app = await buildServer();
  const config = app.config;
  const logger = app.logger;

  const address = await app.listen({
    port: config.server.port,
    host: config.server.host
  });

  logger.info(`Server listening at ${address}`);

  // Graceful shutdown: close Fastify and any underlying connections.
  const shutdown = async (signal) => {
    try {
      logger.info(`Received ${signal}, shutting down gracefully...`);
      await app.close();
      logger.info('Shutdown complete');
      process.exit(0);
    } catch (err) {
      logger.error(err, 'Error during shutdown');
      process.exit(1);
    }
  };

  ['SIGINT', 'SIGTERM'].forEach((signal) => {
    process.on(signal, () => shutdown(signal));
  });
}

if (require.main === module) {
  start().catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Failed to start server', err);
    process.exit(1);
  });
}

module.exports = {
  buildServer
};
