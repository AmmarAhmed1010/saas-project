const healthSchema = require('../schemas/healthSchema');

async function healthRoutes(fastify) {
  fastify.get('/health', {
    schema: healthSchema.getHealth,
    config: {
      // Health is global; it must not depend on tenant resolution.
      tenant: { required: false }
    }
  }, async (request, reply) => {
    const controller = request.diScope.resolve('healthController');
    const result = await controller.getHealth();
    return reply.send(result);
  });
}

module.exports = healthRoutes;
