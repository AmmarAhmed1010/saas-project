const bcrypt = require('bcryptjs');

class AuthService {
  constructor({ userRepository, jwtStrategy, logger, auditLogger }) {
    this.userRepository = userRepository;
    this.jwtStrategy = jwtStrategy;
    this.logger = logger;
    this.auditLogger = auditLogger;
  }

  async loginWithPassword({ email, password, tenant }) {
    if (!tenant) {
      const error = new Error('Tenant context is required for login');
      error.statusCode = 400;
      throw error;
    }

    const user = await this.userRepository.findByEmail(email);
    if (!user || !user.is_active) {
      const error = new Error('Invalid credentials');
      error.statusCode = 401;
      throw error;
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      const error = new Error('Invalid credentials');
      error.statusCode = 401;
      throw error;
    }

    const tokens = this._issueTokens({ user, tenant });

    const safeUser = {
      id: user.id,
      email: user.email,
      role: user.role,
      scopes: user.scopes || []
    };

    if (this.auditLogger) {
      this.auditLogger.info({
        event: 'auth.login',
        tenantId: tenant.id,
        userId: user.id,
        email: user.email
      });
    }

    return { user: safeUser, tokens };
  }

  _issueTokens({ user, tenant }) {
    const tenantId = tenant.id;
    const role = user.role;
    const scopes = user.scopes || [];

    const accessToken = this.jwtStrategy.signAccessToken({
      userId: user.id,
      tenantId,
      role,
      scopes
    });

    const refreshToken = this.jwtStrategy.signRefreshToken({
      userId: user.id,
      tenantId,
      role,
      scopes
    });

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer'
    };
  }

  async refreshTokens({ refreshToken, tenant }) {
    if (!refreshToken) {
      const error = new Error('Refresh token is required');
      error.statusCode = 400;
      throw error;
    }

    let payload;
    try {
      payload = this.jwtStrategy.verifyRefreshToken(refreshToken);
    } catch (err) {
      throw err;
    }

    if (tenant && payload.tenantId !== tenant.id) {
      const error = new Error('Refresh token does not belong to this tenant');
      error.statusCode = 403;
      throw error;
    }

    // In a full implementation we would enforce single-use refresh tokens
    // using a backing store (e.g. Redis or database) to implement secure
    // rotation and revocation. The JWT payload is designed for that, and
    // the store can be injected into this service later without changing
    // call sites.

    const user = await this.userRepository.findById(payload.sub);
    if (!user || !user.is_active) {
      const error = new Error('User no longer exists or is inactive');
      error.statusCode = 401;
      throw error;
    }

    const result = this._issueTokens({ user, tenant: tenant || { id: payload.tenantId } });

    if (this.auditLogger) {
      this.auditLogger.info({
        event: 'auth.refresh',
        tenantId: tenant ? tenant.id : payload.tenantId,
        userId: user.id
      });
    }

    return result;
  }
}

module.exports = AuthService;
