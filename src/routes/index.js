async function registerRoutes(fastify, opts) {
  // v1 API namespace. Additional domain routes (auth, tenants, billing, etc.)
  // will be mounted under this prefix.
  fastify.register(require('./healthRoutes'), { prefix: '/v1' });
  fastify.register(require('./authRoutes'), { prefix: '/v1' });
}

module.exports = registerRoutes;
