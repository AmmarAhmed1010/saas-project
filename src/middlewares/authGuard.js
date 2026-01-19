// Authentication and authorization guard.
//
// This plugin inspects per-route configuration to decide whether a
// request must be authenticated and which roles / scopes are required:
//
//   config: {
//     auth: {
//       required: true,
//       roles: ['admin', 'editor'],
//       scopes: ['billing:write']
//     },
//     tenant: {
//       required: true
//     }
//   }
//
// If `auth.required` is true, the plugin will:
// - Validate the Bearer token using JwtStrategy.
// - Ensure the JWT tenantId matches request.tenant.id when present.
// - Run RBAC checks using AuthorizationStrategy.
// - Attach the authenticated principal to request.user.
async function authGuardPlugin(fastify) {
  fastify.decorateRequest('user', null);

  fastify.addHook('preHandler', async (request, reply) => {
    const routeConfig = request.context && request.context.config ? request.context.config : {};
    const authConfig = routeConfig.auth || {};

    const isAuthRequired = authConfig.required === true;
    if (!isAuthRequired) {
      return;
    }

    if (!request.diScope) {
      const error = new Error('Awilix DI scope not initialised on request');
      error.statusCode = 500;
      throw error;
    }

    const scope = request.diScope;
    const jwtStrategy = scope.resolve('jwtStrategy');
    const authorizationStrategy = scope.resolve('authorizationStrategy');

    const header = request.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      const error = new Error('Authorization header with Bearer token is required');
      error.statusCode = 401;
      throw error;
    }

    let payload;
    try {
      payload = jwtStrategy.verifyAccessToken(token);
    } catch (err) {
      throw err;
    }

    // Enforce tenant binding at the token level: a token issued for
    // tenant A must not be used against tenant B.
    if (request.tenant && payload.tenantId && payload.tenantId !== request.tenant.id) {
      const error = new Error('Token does not belong to this tenant');
      error.statusCode = 403;
      throw error;
    }

    const user = {
      id: payload.sub,
      role: payload.role,
      scopes: payload.scopes || [],
      tenantId: payload.tenantId
    };

    authorizationStrategy.authorize({
      user,
      allowedRoles: authConfig.roles,
      requiredScopes: authConfig.scopes
    });

    request.user = user;
  });
}

module.exports = authGuardPlugin;
