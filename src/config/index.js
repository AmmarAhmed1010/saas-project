const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

let cachedConfig = null;

function loadEnv() {
  const envPath = path.join(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  } else {
    dotenv.config();
  }
}

function loadConfig() {
  if (cachedConfig) {
    return cachedConfig;
  }

  loadEnv();

  const env = process.env.NODE_ENV || 'development';

  const config = {
    env,
    app: {
      name: process.env.APP_NAME || 'Multi-tenant SaaS Backend',
      version: process.env.APP_VERSION || '0.1.0'
    },
    server: {
      host: process.env.APP_HOST || '0.0.0.0',
      port: parseInt(process.env.APP_PORT || '3000', 10)
    },
    security: {
      domain: process.env.APP_DOMAIN || 'localhost'
    },
    logger: {
      level: process.env.APP_LOG_LEVEL || 'info'
    },
    database: {
      // Base connection used for the global (public) schema and for
      // discovering tenants. Tenant-specific schemas will be attached
      // in later steps using this configuration as a template.
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      username: process.env.DB_USERNAME || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      name: process.env.DB_NAME || 'saas_app',
      ssl: String(process.env.DB_SSL || 'false').toLowerCase() === 'true',
      poolSize: parseInt(process.env.DB_POOL_SIZE || '10', 10),
      schema: 'public',
      // Prefix for tenant schemas. A tenant with id "acme" will map to
      // schema name `tenant_acme` by default.
      tenantSchemaPrefix: process.env.DB_TENANT_SCHEMA_PREFIX || 'tenant_'
    },
    auth: {
      jwt: {
        accessSecret: process.env.JWT_ACCESS_SECRET || 'change-me-access-secret',
        refreshSecret: process.env.JWT_REFRESH_SECRET || 'change-me-refresh-secret',
        accessExpiresInSeconds: parseInt(process.env.JWT_ACCESS_EXPIRES_IN || '900', 10),
        refreshExpiresInSeconds: parseInt(process.env.JWT_REFRESH_EXPIRES_IN || '1209600', 10),
        issuer: process.env.JWT_ISSUER || 'saas-backend',
        audience: process.env.JWT_AUDIENCE || 'saas-clients'
      }
    },
    session: {
      cookieName: process.env.SESSION_COOKIE_NAME || 'saas_sess',
      ttlSeconds: parseInt(process.env.SESSION_TTL_SECONDS || '86400', 10)
    },
    redis: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      password: process.env.REDIS_PASSWORD || undefined
    },
    rateLimit: {
      max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
      timeWindowMs: parseInt(process.env.RATE_LIMIT_TIME_WINDOW || '60000', 10)
    },
    rabbitmq: {
      url: process.env.RABBITMQ_URL || 'amqp://localhost:5672'
    },
    metrics: {
      enabled: String(process.env.METRICS_ENABLED || 'true').toLowerCase() === 'true'
    }
    // Redis, RabbitMQ and other sections are added in later steps
  };

  cachedConfig = config;
  return config;
}

module.exports = {
  loadConfig
};
