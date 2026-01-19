module.exports = class CreateTenantsTable1700000000000 {
  name = 'CreateTenantsTable1700000000000';

  async up(queryRunner) {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.tenants (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        key varchar(128) NOT NULL UNIQUE,
        name varchar(255) NOT NULL,
        subdomain varchar(255) UNIQUE,
        schema_name varchar(128) NOT NULL,
        is_active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_tenants_key ON public.tenants(key)
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_tenants_subdomain ON public.tenants(subdomain)
    `);
  }

  async down(queryRunner) {
    await queryRunner.query('DROP TABLE IF EXISTS public.tenants');
  }
};
