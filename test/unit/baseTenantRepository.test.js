const BaseTenantRepository = require('../../src/repositories/baseTenantRepository');

describe('BaseTenantRepository', () => {
  test('throws if initialised without tenant context', () => {
    expect(() => new BaseTenantRepository({ config: {}, tenant: null, logger: null })).toThrow(
      'BaseTenantRepository initialised without tenant context'
    );
  });
});
