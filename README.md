# Multi-tenant SaaS Backend Boilerplate (Fastify, Node.js)

This repository provides a **production-ready, multi-tenant SaaS backend boilerplate** built on **Fastify** and **Node.js (JavaScript only)**. It is inspired by `SevenSquare-Tech/multi-tenant-saas-boilerplate` but implemented as a **monolith with strict modular boundaries**, **schema-per-tenant isolation**, and **clean architecture with DI (Awilix)**.

## Key Features

- **Fastify** HTTP server with REST APIs only
- **Clean Architecture + Dependency Injection (Awilix)**
- **PostgreSQL + TypeORM** with **schema-per-tenant** isolation
- **Tenant resolution** via headers (`x-tenant-id`, `x-tenant-key`) and subdomains
- **JWT auth** (access + refresh), **RBAC** (roles + scopes), and **Redis-backed sessions**
- **Redis** for caching/session store and **rate limiting** via `@fastify/rate-limit`
- **RabbitMQ** for async jobs and decoupled workflows (email job example)
- **AJV validation** via Fastify route schemas
- **Winston logging** + dedicated **audit logger**
- **Prometheus metrics** via `@fastify/metrics` (`/metrics` endpoint)
- **Docker + docker-compose** (Fastify, Postgres, Redis, RabbitMQ)
- **GitHub Actions CI** running unit tests
- **Jest + Supertest** tests (unit, integration, e2e skeletons)

---

## Architecture Overview

### High-level layout

```text
src/
 ├─ config/        # Environment-driven config, DB config
 ├─ di/            # Awilix container + Fastify DI plugin
 ├─ routes/        # Route modules (v1 API)
 ├─ controllers/   # HTTP controllers (thin)
 ├─ services/      # Business logic services
 ├─ repositories/  # Data access (TypeORM + tenant-aware repos)
 ├─ models/        # TypeORM entity schemas
 ├─ mediators/     # (Reserved for CQRS/mediator patterns)
 ├─ schemas/       # AJV route schemas
 ├─ strategies/    # Auth, RBAC, OAuth strategies
 ├─ middlewares/   # Fastify plugins (tenant, auth, sessions, logging)
 ├─ utils/         # Logger, RabbitMQ, audit logger, tenant connections
 ├─ jobs/          # RabbitMQ producers/consumers
 ├─ migrations/    # Public + tenant migrations (TypeORM style)
 └─ server.js      # Fastify bootstrap

scripts/
 ├─ create-tenant.js    # Create a new tenant + schema
 ├─ migrate-tenants.js  # Run public + tenant migrations
 └─ seed.js             # Seed default admin users per tenant

test/
 ├─ unit/         # Pure unit tests
 ├─ integration/  # Integration tests (Fastify + real deps)
 └─ e2e/          # E2E / contract tests (tenant isolation etc.)
```

### Clean Architecture + DI

- **Controllers** are thin: they map HTTP requests to service calls and return results.
- **Services** encapsulate business rules (auth, tenants, sessions, jobs).
- **Repositories** hide persistence details and are split into:
  - **Global repositories** (e.g., `TenantRepository`) using the **public schema** TypeORM `DataSource`.
  - **Tenant-scoped repositories** extending `BaseTenantRepository`, which uses the **tenant schema** `DataSource` from `tenantConnectionManager`.
- **Awilix** container (`src/di/container.js`) is the composition root and wires:
  - `config`, `logger`, `auditLogger`
  - strategies (`JwtStrategy`, `AuthorizationStrategy`, OAuth stubs)
  - services (`AuthService`, `TenantService`, `SessionService`, `EmailJobService`)
  - repositories and controllers

Each **request** gets its own **DI scope** via `diPlugin`, allowing tenant/user/session context to be injected without global state.

---

## Multi-tenancy Strategy

### Tenant Resolution

The **tenant context middleware** (`src/middlewares/tenantContext.js`) resolves the tenant on each request where
`config.tenant.required === true` on the route:

Resolution order:

1. **Header `x-tenant-id`**: direct tenant ID
2. **Header `x-tenant-key`**: API-style tenant key
3. **Subdomain**: `<tenant>.APP_DOMAIN` (e.g. `acme.api.example.com`)

If no active tenant is found, a **404** is thrown.

Resolved tenant is attached to:

- `request.tenant`
- `request.diScope` as `tenant` (Awilix value)

### Schema-per-tenant Isolation

- All tenants are registered in the **public** schema table `tenants`.
- Each tenant row has a **`schema_name`** column (e.g. `tenant_acme`).
- Tenant-specific data (e.g., `users` table) lives **only inside that schema**.
- `BaseTenantRepository` + `tenantConnectionManager` ensure:
  - A dedicated **TypeORM `DataSource`** per tenant schema.
  - No cross-tenant access: repositories always operate on the current tenant’s schema.

> **Invariant:** Any business data is fetched via a tenant-scoped repository, so cross-tenant queries are structurally impossible.

---

## Authentication & Authorization

### JWT Auth

- Implemented in `JwtStrategy` (`src/strategies/jwtStrategy.js`).
- Issues **access** and **refresh** tokens containing:
  - `sub` (user ID)
  - `tenantId`
  - `role`
  - `scopes` (array)

- Access token is validated on each protected request by `authGuard` middleware.
- Refresh token is validated in `AuthService.refreshTokens`.

### RBAC + Scopes

- `AuthorizationStrategy` implements a simple **role hierarchy** (`user < editor < admin`).
- Per-route config:

```js
config: {
  tenant: { required: true },
  auth: {
    required: true,
    roles: ['admin'],
    scopes: ['billing:write']
  }
}
```

- `authGuard` will:
  - Require a Bearer token.
  - Verify the token (JWT + issuer/audience).
  - Enforce **tenant binding** (`payload.tenantId === request.tenant.id`).
  - Enforce role and scope requirements.

### Sessions (Redis)

- `SessionService` stores session records in Redis under keys:
  - `sess:<tenantId|global>:<sessionId>`
- `sessionPlugin`:
  - Reads session cookie (`SESSION_COOKIE_NAME`).
  - Loads session and attaches it to `request.session`.
  - Exposes `reply.setSession(payload)` and `reply.clearSession()`.

JWT and sessions can be combined; sessions are preferred for stateful browser flows.

### OAuth2 (Design Only)

- Strategy stubs for **Google**, **GitHub**, and **Facebook** exist under `src/strategies/*OAuthStrategy.js`.
- Each exposes `loginOrRegister({ code, redirectUri, tenant })` and currently throws a `FUTURE` error.

---

## Observability

- **Winston logger** (`src/utils/logger.js`) with console + file transports (`logs/app.log`).
- **Audit logger** (`src/utils/auditLogger.js`) writing to `logs/audit.log`.
  - `AuthService` logs `auth.login` and `auth.refresh` events per tenant.
- **Request logging** middleware (`src/middlewares/requestLogger.js`):
  - Logs method, URL, status, duration, `tenantId`, `userId`.
- **Prometheus metrics** via `@fastify/metrics` at `/metrics`.

---

## Async Jobs (RabbitMQ)

- `src/utils/rabbitmq.js` manages a singleton connection + channel.
- `EmailJobService` publishes messages to `jobs.email` queue.
- `emailJobConsumer` subscribes to `jobs.email` and logs processing.
  - In a real system you would call an email provider here.
- Connections are closed gracefully on server shutdown.

---

## Testing

- **Jest** config in `jest.config.js`.
- **Unit tests** (`npm test` / `npm run test:unit`):
  - `AuthorizationStrategy`, `tenantConnectionManager`, `BaseTenantRepository`, etc.
- **Integration tests** (`npm run test:integration`):
  - Example `health.test.js` (currently `describe.skip` so it doesn’t run by default).
- **E2E tests** (`npm run test:e2e`):
  - Skeleton for tenant isolation contract tests.

> By default the CI workflow runs only **unit tests** so it does not require Postgres/Redis/RabbitMQ.

---

## Docker & Local Development

### Prerequisites

- Docker + docker-compose
- Node.js 18+ (for running scripts directly on host)

### Run with Docker Compose

```bash
cd saas-project
docker-compose up --build
```

This starts:

- `app` (Fastify API on `http://localhost:3000`)
- `postgres` (DB)
- `redis` (cache + sessions + rate limit)
- `rabbitmq` (jobs, with management UI on `http://localhost:15672`)

### Useful Endpoints

- `GET /api/v1/health` – health check
- `GET /docs` – Swagger UI
- `GET /metrics` – Prometheus metrics

---

## Database Migrations & Tenants

### 1. Run migrations

```bash
node scripts/migrate-tenants.js
```

This will:

- Run **public schema** migrations (create `tenants` table).
- For each active tenant, run **tenant schema** migrations (create `users` table).

### 2. Create a tenant

```bash
node scripts/create-tenant.js --key acme --name "Acme Inc" --subdomain acme
```

This will:

- Derive schema name (e.g. `tenant_acme`).
- `CREATE SCHEMA IF NOT EXISTS tenant_acme`.
- Insert a row into `public.tenants`.

### 3. Seed tenants

```bash
node scripts/seed.js
```

For each active tenant this will:

- Create a default admin user if missing:
  - Email: `admin@<tenantKey>.local`
  - Password: `ChangeMe123!` (change in production!)
  - Role: `admin`, scopes: `['*']`

---

## Running Locally without Docker

1. Install dependencies:

```bash
npm install
```

2. Copy and adjust environment:

```bash
cp .env.example .env
# Configure Postgres, Redis, RabbitMQ connection values
```

3. Start the server:

```bash
npm run dev
```

4. Run unit tests:

```bash
npm test
```

To run integration tests you must have Postgres, Redis, and RabbitMQ running and then:

```bash
npm run test:integration
```

---

## Adding New Features

### Add a new tenant-scoped entity

1. Create an **EntitySchema** under `src/models/`.
2. Create a tenant repository extending `BaseTenantRepository`.
3. Use `tenantConnectionManager` to get a per-tenant `DataSource`.
4. Add a tenant migration to `src/migrations/tenant/`.
5. Wire routes → controller → service → repository via DI.

### Add a new API route

1. Define a **schema** under `src/schemas/` for AJV validation.
2. Create a **controller** under `src/controllers/`.
3. Implement a **service** under `src/services/`.
4. Register a **route module** under `src/routes/` and mount it in `routes/index.js`.
5. Use `config.tenant` and `config.auth` to control tenant/auth requirements.

Example route config:

```js
fastify.get('/v1/projects', {
  schema: projectSchema.list,
  config: {
    tenant: { required: true },
    auth: {
      required: true,
      roles: ['editor', 'admin'],
      scopes: ['project:read']
    }
  }
}, handler);
```

---

## Deployment Notes (AWS-ready)

- The app is **stateless**; scale it horizontally behind a load balancer.
- Use **AWS RDS** for PostgreSQL with a single cluster shared by all tenants (schema-per-tenant).
- Use **AWS ElastiCache (Redis)** for sessions, caching, rate limiting.
- Use **Amazon MQ** or a managed RabbitMQ cluster for jobs.
- Expose metrics to **Prometheus** (or Prometheus-compatible) and plug into **Grafana**.
- Store secrets in **AWS SSM Parameter Store** or **Secrets Manager** instead of `.env` in production.

---

## Security Considerations

- Always override defaults in `.env.example` for production (JWT secrets, DB credentials, etc.).
- Prefer HTTPS termination at the load balancer; restrict plain HTTP to internal networks.
- Consider enabling additional Fastify `helmet` options and strict CORS origins per environment.
- Implement strict password policies and 2FA in the real auth flows.

---

## License

This boilerplate is provided as a starting point and may be adapted freely within your organization.
