const { asValue } = require('awilix');

// Multi-tenant context middleware. This plugin is responsible for:
// - Resolving the current tenant using headers and subdomain.
// - Attaching the tenant object to request.tenant.
// - Registering the tenant in the Awilix request scope so services and
//   repositories can access it without coupling to Fastify.
//
// Database-level schema isolation for each tenant will be layered on top of
// this in a dedicated tenant connection manager.
async function tenantContextPlugin(fastify) {
  const logger = fastify.logger;

  fastify.decorateRequest('tenant', null);

  fastify.addHook('onRequest', async (request, reply) => {
    // Some routes (health, docs, etc.) are intentionally tenant-agnostic.
    const routeConfig = request.context && request.context.config ? request.context.config : {};
    const tenantConfig = routeConfig.tenant || {};
    const isTenantRequired = tenantConfig.required === true;

    if (!isTenantRequired) {
      return;
    }

    if (!request.diScope) {
      const error = new Error('Awilix DI scope not initialised on request');
      error.statusCode = 500;
      throw error;
    }

    const scope = request.diScope;
    const tenantService = scope.resolve('tenantService');

    const tenantId = request.headers['x-tenant-id'];
    const tenantKey = request.headers['x-tenant-key'];
    const host = request.headers.host;

    try {
      const tenant = await tenantService.resolveTenant({ tenantId, tenantKey, host });

      request.tenant = tenant;

      scope.register({
        tenant: asValue(tenant)
      });
    } catch (err) {
      if (logger && logger.warn) {
        logger.warn({ err }, 'Failed to resolve tenant');
      }
      throw err;
    }
  });
}

module.exports = tenantContextPlugin;
