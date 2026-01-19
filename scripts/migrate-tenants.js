#!/usr/bin/env node

// Runs database migrations for the public schema and all tenant schemas.
//
// Usage:
//   node scripts/migrate-tenants.js

const { DataSource } = require('typeorm');
const path = require('path');

const { loadConfig } = require('../src/config');
const { createLogger } = require('../src/utils/logger');
const TenantEntity = require('../src/models/tenantEntity');

const CreateTenantsTable1700000000000 = require('../src/migrations/public/1700000000000-CreateTenantsTable');
const CreateUsersTable1700000000001 = require('../src/migrations/tenant/1700000000001-CreateUsersTable');

async function migrate() {
  const config = loadConfig();
  const logger = createLogger(config);
  const db = config.database;

  const publicDataSource = new DataSource({
    type: 'postgres',
    host: db.host,
    port: db.port,
    username: db.username,
    password: db.password,
    database: db.name,
    schema: 'public',
    ssl: db.ssl || false,
    synchronize: false,
    logging: false,
    entities: [TenantEntity],
    migrations: [CreateTenantsTable1700000000000]
  });

  try {
    await publicDataSource.initialize();
    logger.info('Running public schema migrations...');
    await publicDataSource.runMigrations();

    const tenantRepo = publicDataSource.getRepository('Tenant');
    const tenants = await tenantRepo.find({ where: { is_active: true } });

    logger.info({ count: tenants.length }, 'Running tenant migrations');

    for (const tenant of tenants) {
      const schemaName = tenant.schema_name;
      const tenantDataSource = new DataSource({
        type: 'postgres',
        host: db.host,
        port: db.port,
        username: db.username,
        password: db.password,
        database: db.name,
        schema: schemaName,
        ssl: db.ssl || false,
        synchronize: false,
        logging: false,
        entities: [],
        migrations: [CreateUsersTable1700000000001]
      });

      logger.info({ schemaName }, 'Migrating tenant schema');
      await tenantDataSource.initialize();
      await tenantDataSource.query(`CREATE SCHEMA IF NOT EXISTS "${schemaName}"`);
      await tenantDataSource.runMigrations();
      await tenantDataSource.destroy();
    }

    await publicDataSource.destroy();
    logger.info('Migrations completed');
  } catch (err) {
    logger.error({ err }, 'Migration failed');
    process.exitCode = 1;
  }
}

if (require.main === module) {
  migrate();
}
