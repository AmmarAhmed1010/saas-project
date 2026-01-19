class TenantRepository {
  constructor({ appDataSource }) {
    this.appDataSource = appDataSource;
  }

  get repository() {
    if (!this.appDataSource || !this.appDataSource.isInitialized) {
      const error = new Error('TenantRepository initialised before database connection');
      error.statusCode = 500;
      throw error;
    }
    return this.appDataSource.getRepository('Tenant');
  }

  async findById(id) {
    if (!id) return null;
    return this.repository.findOne({ where: { id, is_active: true } });
  }

  async findByKey(key) {
    if (!key) return null;
    return this.repository.findOne({ where: { key, is_active: true } });
  }

  async findBySubdomain(subdomain) {
    if (!subdomain) return null;
    return this.repository.findOne({ where: { subdomain, is_active: true } });
  }
}

module.exports = TenantRepository;
