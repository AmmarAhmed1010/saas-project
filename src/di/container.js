const { createContainer, asClass, asValue, InjectionMode } = require('awilix');
const { createAuditLogger } = require('../utils/auditLogger');
const HealthService = require('../services/healthService');
const HealthController = require('../controllers/healthController');
const TenantRepository = require('../repositories/tenantRepository');
const TenantService = require('../services/tenantService');
const UserRepository = require('../repositories/userRepository');
const AuthService = require('../services/authService');
const AuthController = require('../controllers/authController');
const JwtStrategy = require('../strategies/jwtStrategy');
const AuthorizationStrategy = require('../strategies/authorization');
const GoogleOAuthStrategy = require('../strategies/googleOAuthStrategy');
const GitHubOAuthStrategy = require('../strategies/githubOAuthStrategy');
const FacebookOAuthStrategy = require('../strategies/facebookOAuthStrategy');
const SessionService = require('../services/sessionService');
const EmailJobService = require('../jobs/emailJobService');

// Root application container. In production this is created once at startup,
// and each request receives a child scope (see diPlugin) so that tenant-specific
// and request-scoped dependencies can be attached without leaking across requests.
function createAppContainer(deps) {
  const container = createContainer({
    injectionMode: InjectionMode.PROXY
  });

  const { config, logger } = deps;
  const auditLogger = createAuditLogger(config);

  container.register({
    // Core singletons
    config: asValue(config),
    logger: asValue(logger),
    auditLogger: asValue(auditLogger),

    // Strategies
    jwtStrategy: asClass(JwtStrategy).singleton(),
    authorizationStrategy: asClass(AuthorizationStrategy).singleton(),
    googleOAuthStrategy: asClass(GoogleOAuthStrategy).scoped(),
    githubOAuthStrategy: asClass(GitHubOAuthStrategy).scoped(),
    facebookOAuthStrategy: asClass(FacebookOAuthStrategy).scoped(),

    // Services
    healthService: asClass(HealthService).singleton(),
    tenantService: asClass(TenantService).scoped(),
    authService: asClass(AuthService).scoped(),
    sessionService: asClass(SessionService).scoped(),
    emailJobService: asClass(EmailJobService).scoped(),

    // Global tenant catalog access. The repository uses the public-schema
    // DataSource, which is injected at runtime once the database is
    // initialised by the server bootstrap.
    tenantRepository: asClass(TenantRepository).scoped(),

    // Tenant-scoped repositories
    userRepository: asClass(UserRepository).scoped(),

    // Controllers (scoped so they can see request/tenant context later)
    healthController: asClass(HealthController).scoped(),
    authController: asClass(AuthController).scoped()
  });

  return container;
}

module.exports = {
  createAppContainer
};
