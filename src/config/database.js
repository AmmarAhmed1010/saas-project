const { DataSource } = require('typeorm');
const { loadConfig } = require('./index');

let appDataSource;

function createDataSource(config) {
  const db = config.database;

  return new DataSource({
    type: 'postgres',
    host: db.host,
    port: db.port,
    username: db.username,
    password: db.password,
    database: db.name,
    schema: db.schema,
    ssl: db.ssl || false,
    synchronize: false,
    logging: false,
    // Only global entities (e.g. Tenant) live in the public schema.
    // Tenant-specific entities will be configured per-schema in a
    // dedicated connection manager in a later step.
    entities: [
      require('../models/tenantEntity')
    ],
    migrations: []
  });
}

function getAppDataSource() {
  if (!appDataSource) {
    const config = loadConfig();
    appDataSource = createDataSource(config);
  }
  return appDataSource;
}

async function initializeAppDataSource({ config, logger }) {
  if (!appDataSource) {
    appDataSource = createDataSource(config);
  }

  if (!appDataSource.isInitialized) {
    try {
      await appDataSource.initialize();
      if (logger) {
        logger.info('PostgreSQL connection initialized for public schema');
      }
    } catch (err) {
      if (logger) {
        logger.error({ err }, 'Failed to initialize PostgreSQL connection');
      }
      throw err;
    }
  }

  return appDataSource;
}

module.exports = {
  getAppDataSource,
  initializeAppDataSource
};
