#!/usr/bin/env node

// Creates a new tenant entry and its database schema.
//
// Usage:
//   node scripts/create-tenant.js --key acme --name "Acme Inc" --subdomain acme

const { loadConfig } = require('../src/config');
const { createLogger } = require('../src/utils/logger');
const { initializeAppDataSource } = require('../src/config/database');

function parseArgs(argv) {
  const args = {};
  argv.forEach((arg) => {
    if (arg.startsWith('--')) {
      const [k, v] = arg.replace(/^--/, '').split('=');
      args[k] = v || true;
    }
  });
  return args;
}

async function createTenant() {
  const args = parseArgs(process.argv.slice(2));
  const key = args.key;
  const name = args.name || key;
  const subdomain = args.subdomain || key;

  if (!key) {
    // eslint-disable-next-line no-console
    console.error('Missing required --key argument');
    process.exit(1);
  }

  const config = loadConfig();
  const logger = createLogger(config);

  const ds = await initializeAppDataSource({ config, logger });
  const repo = ds.getRepository('Tenant');

  const existing = await repo.findOne({ where: { key } });
  if (existing) {
    logger.error({ key }, 'Tenant with this key already exists');
    process.exit(1);
  }

  const schemaBase = config.database.tenantSchemaPrefix || 'tenant_';
  const safeKey = String(key).toLowerCase().replace(/[^a-z0-9_]/g, '_');
  const schemaName = `${schemaBase}${safeKey}`;

  await ds.query(`CREATE SCHEMA IF NOT EXISTS "${schemaName}"`);

  const tenant = repo.create({
    key,
    name,
    subdomain,
    schema_name: schemaName,
    is_active: true
  });

  const saved = await repo.save(tenant);
  logger.info({ id: saved.id, key, schemaName }, 'Tenant created');

  // eslint-disable-next-line no-console
  console.log(JSON.stringify(saved, null, 2));

  await ds.destroy();
}

if (require.main === module) {
  createTenant().catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Failed to create tenant', err);
    process.exit(1);
  });
}
