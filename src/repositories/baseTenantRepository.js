const { getOrCreateTenantDataSource } = require('../utils/tenantConnectionManager');

// Base class for all tenant-scoped repositories. Concrete repositories provide
// their TypeORM EntitySchema(s) via the `entities` property and call
// `getRepository()` to obtain a tenant-specific repository instance.
class BaseTenantRepository {
  constructor({ config, tenant, logger }) {
    this.config = config;
    this.tenant = tenant;
    this.logger = logger;

    if (!this.tenant) {
      const error = new Error('BaseTenantRepository initialised without tenant context');
      error.statusCode = 500;
      throw error;
    }
  }

  // Override in subclasses with one or more EntitySchema
  get entities() {
    return [];
  }

  async getDataSource() {
    return getOrCreateTenantDataSource({
      config: this.config,
      tenant: this.tenant,
      entities: this.entities,
      logger: this.logger
    });
  }

  async getRepository(entityName) {
    const ds = await this.getDataSource();
    const target = entityName || (this.entities && this.entities[0]);
    if (!target) {
      const error = new Error('No entity specified for BaseTenantRepository');
      error.statusCode = 500;
      throw error;
    }
    return ds.getRepository(target);
  }
}

module.exports = BaseTenantRepository;
