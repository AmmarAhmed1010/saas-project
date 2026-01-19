jest.mock('typeorm', () => {
  class DataSource {
    constructor(options) {
      this.options = options;
      this.isInitialized = false;
    }

    async initialize() {
      this.isInitialized = true;
      return this;
    }

    async destroy() {
      this.isInitialized = false;
    }

    getRepository() {
      return {};
    }
  }

  return { DataSource };
});

const {
  getOrCreateTenantDataSource,
  closeAllTenantDataSources
} = require('../../src/utils/tenantConnectionManager');

describe('tenantConnectionManager', () => {
  const baseConfig = {
    database: {
      host: 'localhost',
      port: 5432,
      username: 'user',
      password: 'pass',
      name: 'db',
      ssl: false
    }
  };

  const logger = {
    info: jest.fn(),
    error: jest.fn()
  };

  afterEach(async () => {
    await closeAllTenantDataSources(logger);
    jest.clearAllMocks();
  });

  test('creates one DataSource per tenant schema', async () => {
    const tenantA = { id: 'a', schema_name: 'tenant_a' };
    const tenantB = { id: 'b', schema_name: 'tenant_b' };

    const dsA1 = await getOrCreateTenantDataSource({ config: baseConfig, tenant: tenantA, entities: [], logger });
    const dsA2 = await getOrCreateTenantDataSource({ config: baseConfig, tenant: tenantA, entities: [], logger });
    const dsB = await getOrCreateTenantDataSource({ config: baseConfig, tenant: tenantB, entities: [], logger });

    expect(dsA1).toBe(dsA2);
    expect(dsA1).not.toBe(dsB);
    expect(dsA1.options.schema).toBe('tenant_a');
    expect(dsB.options.schema).toBe('tenant_b');
  });

  test('throws when tenant schema_name is missing', async () => {
    await expect(
      getOrCreateTenantDataSource({ config: baseConfig, tenant: { id: 'x' }, entities: [], logger })
    ).rejects.toThrow('Tenant schema_name is required to create tenant DataSource');
  });
});
