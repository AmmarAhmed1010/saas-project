// Lightweight request/response logger that feeds structured events into
// the central Winston logger. Fastify's built-in logger is disabled so
// that all logs go through the same pipeline.
async function requestLoggerPlugin(fastify) {
  const logger = fastify.logger;

  fastify.addHook('onRequest', (request, reply, done) => {
    request._startAt = process.hrtime.bigint();
    done();
  });

  fastify.addHook('onResponse', (request, reply, done) => {
    try {
      const end = process.hrtime.bigint();
      const start = request._startAt;
      const durationMs = start ? Number(end - start) / 1e6 : null;

      const tenantId = request.tenant ? request.tenant.id : null;
      const userId = request.user ? request.user.id : null;

      logger.info({
        method: request.raw.method,
        url: request.raw.url,
        statusCode: reply.statusCode,
        durationMs,
        tenantId,
        userId
      }, 'HTTP request completed');
    } catch (err) {
      // Logging must never break the request lifecycle.
    }

    done();
  });
}

module.exports = requestLoggerPlugin;
