#!/usr/bin/env node

// Seeds default data for tenants (e.g. admin user).
//
// Usage:
//   node scripts/seed.js

const bcrypt = require('bcryptjs');

const { loadConfig } = require('../src/config');
const { createLogger } = require('../src/utils/logger');
const { initializeAppDataSource } = require('../src/config/database');
const { getOrCreateTenantDataSource, closeAllTenantDataSources } = require('../src/utils/tenantConnectionManager');
const UserEntity = require('../src/models/userEntity');

async function seed() {
  const config = loadConfig();
  const logger = createLogger(config);

  const ds = await initializeAppDataSource({ config, logger });
  const tenantRepo = ds.getRepository('Tenant');
  const tenants = await tenantRepo.find({ where: { is_active: true } });

  logger.info({ count: tenants.length }, 'Seeding tenants');

  for (const tenant of tenants) {
    const tenantDs = await getOrCreateTenantDataSource({ config, tenant, entities: [UserEntity], logger });
    const userRepo = tenantDs.getRepository(UserEntity);

    const email = 'admin@' + tenant.key + '.local';
    let admin = await userRepo.findOne({ where: { email } });

    if (!admin) {
      const passwordHash = await bcrypt.hash('ChangeMe123!', 10);
      admin = userRepo.create({
        email,
        password_hash: passwordHash,
        role: 'admin',
        scopes: ['*'],
        is_active: true
      });
      await userRepo.save(admin);
      logger.info({ tenantId: tenant.id, email }, 'Created default admin user');
    }
  }

  await ds.destroy();
  await closeAllTenantDataSources(logger);
}

if (require.main === module) {
  seed().catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Failed to seed data', err);
    process.exit(1);
  });
}
