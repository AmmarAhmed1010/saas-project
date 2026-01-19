const { asValue } = require('awilix');

// Fastify plugin that wires Awilix into the request lifecycle.
// Each request gets its own DI scope so we can attach tenant-specific
// dependencies and avoid cross-request state leakage.
async function diPlugin(fastify, opts) {
  const { container } = opts;

  if (!container) {
    throw new Error('diPlugin requires a root Awilix container');
  }

  fastify.decorateRequest('diScope', null);

  fastify.addHook('onRequest', (request, reply, done) => {
    const scope = container.createScope();

    // Attach low-level request primitives so services/controllers can
    // access them via DI without importing Fastify directly.
    scope.register({
      request: asValue(request),
      reply: asValue(reply)
    });

    request.diScope = scope;
    done();
  });

  fastify.addHook('onClose', async (_instance, done) => {
    // Dispose container resources (db pools, message brokers, etc.)
    // when Fastify shuts down.
    if (typeof container.dispose === 'function') {
      await container.dispose();
    }
    done();
  });
}

module.exports = {
  diPlugin
};
