const { EntitySchema } = require('typeorm');

// Tenant-scoped user model. Every tenant schema will have its own `users`
// table, guaranteeing strict data isolation between tenants.
module.exports = new EntitySchema({
  name: 'User',
  tableName: 'users',
  columns: {
    id: {
      type: 'uuid',
      primary: true,
      generated: 'uuid'
    },
    email: {
      type: 'varchar',
      length: 255,
      unique: true
    },
    password_hash: {
      type: 'varchar',
      length: 255
    },
    role: {
      type: 'varchar',
      length: 32,
      default: 'user'
    },
    scopes: {
      type: 'simple-array',
      nullable: true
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
      name: 'idx_users_email',
      columns: ['email'],
      unique: true
    }
  ]
});
