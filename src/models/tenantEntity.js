const { EntitySchema } = require('typeorm');

// Global Tenant catalog stored in the public schema. This entity is used to
// look up tenant metadata (schema name, status, auth keys, etc.). All
// tenant-specific business data will live in per-tenant schemas defined by
// the `schema_name` column.
module.exports = new EntitySchema({
  name: 'Tenant',
  tableName: 'tenants',
  columns: {
    id: {
      type: 'uuid',
      primary: true,
      generated: 'uuid'
    },
    key: {
      type: 'varchar',
      length: 128,
      unique: true
    },
    name: {
      type: 'varchar',
      length: 255
    },
    subdomain: {
      type: 'varchar',
      length: 255,
      nullable: true,
      unique: true
    },
    schema_name: {
      type: 'varchar',
      length: 128
    },
    is_active: {
      type: 'boolean',
      default: true
    },
    created_at: {
      type: 'timestamp with time zone',
      createDate: true
    },
    updated_at: {
      type: 'timestamp with time zone',
      updateDate: true
    }
  },
  indices: [
    {
      name: 'idx_tenants_key',
      columns: ['key'],
      unique: true
    },
    {
      name: 'idx_tenants_subdomain',
      columns: ['subdomain'],
      unique: true
    }
  ]
});
