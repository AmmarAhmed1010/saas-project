const { DataSource } = require('typeorm');

// In-memory cache of tenant-specific DataSources keyed by schema name.
// In a real production deployment, you may want to add bounds and
// eviction policies based on tenant activity.
const tenantDataSources = new Map();

function createTenantDataSource({ config, tenant, entities }) {
  const db = config.database;

  if (!tenant || !tenant.schema_name) {
    const error = new Error('Tenant schema_name is required to create tenant DataSource');
    error.statusCode = 500;
    throw error;
  }

  return new DataSource({
    type: 'postgres',
    host: db.host,
    port: db.port,
    username: db.username,
    password: db.password,
    database: db.name,
    schema: tenant.schema_name,
    ssl: db.ssl || false,
    synchronize: false,
    logging: false,
    entities: entities || [],
    migrations: []
  });
}

async function getOrCreateTenantDataSource({ config, tenant, entities, logger }) {
  const schemaName = tenant.schema_name;

  if (tenantDataSources.has(schemaName)) {
    const existing = tenantDataSources.get(schemaName);
    if (!existing.isInitialized) {
      await existing.initialize();
    }
    return existing;
  }

  const dataSource = createTenantDataSource({ config, tenant, entities });
  await dataSource.initialize();
  tenantDataSources.set(schemaName, dataSource);

  if (logger && logger.info) {
    logger.info({ schemaName }, 'Initialised tenant DataSource');
  }

  return dataSource;
}

async function closeAllTenantDataSources(logger) {
  const closers = [];

  for (const [schemaName, dataSource] of tenantDataSources.entries()) {
    if (dataSource.isInitialized) {
      closers.push(
        dataSource.destroy().catch((err) => {
          if (logger && logger.error) {
            logger.error({ err, schemaName }, 'Failed to close tenant DataSource');
          }
        })
      );
    }
  }

  await Promise.all(closers);
  tenantDataSources.clear();
}

module.exports = {
  getOrCreateTenantDataSource,
  closeAllTenantDataSources
};
