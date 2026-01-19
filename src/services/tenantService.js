class TenantService {
  constructor({ tenantRepository, config, logger }) {
    this.tenantRepository = tenantRepository;
    this.config = config;
    this.logger = logger;
  }

  _extractSubdomain(host) {
    if (!host) return null;

    const domain = this.config.security.domain;
    if (!domain) return null;

    const hostWithoutPort = host.split(':')[0].toLowerCase();
    const domainLower = domain.toLowerCase();

    if (hostWithoutPort === domainLower) {
      return null;
    }

    if (!hostWithoutPort.endsWith(`.${domainLower}`)) {
      // Host does not match our configured root domain; in local
      // development this likely means direct host-based access.
      return null;
    }

    const subdomain = hostWithoutPort.replace(`.${domainLower}`, '');
    return subdomain || null;
  }

  async resolveTenant({ tenantId, tenantKey, host }) {
    let tenant = null;

    // Priority 1: explicit tenant ID header
    if (!tenant && tenantId) {
      tenant = await this.tenantRepository.findById(tenantId);
    }

    // Priority 2: tenant key (API key-style identifier)
    if (!tenant && tenantKey) {
      tenant = await this.tenantRepository.findByKey(tenantKey);
    }

    // Priority 3: subdomain-based resolution
    if (!tenant && host) {
      const subdomain = this._extractSubdomain(host);
      if (subdomain) {
        tenant = await this.tenantRepository.findBySubdomain(subdomain);
      }
    }

    if (!tenant || tenant.is_active === false) {
      const error = new Error('Tenant not found or inactive');
      error.statusCode = 404;
      throw error;
    }

    if (this.logger) {
      this.logger.debug && this.logger.debug({ tenantId: tenant.id }, 'Resolved tenant');
    }

    return tenant;
  }
}

module.exports = TenantService;
