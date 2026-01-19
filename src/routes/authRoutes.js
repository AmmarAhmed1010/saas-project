const authSchema = require('../schemas/authSchema');

async function authRoutes(fastify) {
  // Email/password login. Tenant is required but the route itself is
  // unauthenticated since it issues the first token pair.
  fastify.post('/auth/login', {
    schema: authSchema.login,
    config: {
      tenant: { required: true },
      auth: { required: false }
    }
  }, async (request, reply) => {
    const controller = request.diScope.resolve('authController');
    const result = await controller.login(request);
    return reply.send(result);
  });

  // Refresh access/refresh tokens. This is also unauthenticated at the
  // HTTP level because the refresh token is part of the body and will be
  // validated by AuthService.
  fastify.post('/auth/refresh', {
    schema: authSchema.refresh,
    config: {
      tenant: { required: true },
      auth: { required: false }
    }
  }, async (request, reply) => {
    const controller = request.diScope.resolve('authController');
    const result = await controller.refresh(request);
    return reply.send(result);
  });
}

module.exports = authRoutes;
