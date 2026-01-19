const jwt = require('jsonwebtoken');

class JwtStrategy {
  constructor({ config }) {
    this.config = config;
  }

  _accessConfig() {
    return this.config.auth.jwt;
  }

  _refreshConfig() {
    return this.config.auth.jwt;
  }

  signAccessToken({ userId, tenantId, role, scopes }) {
    const cfg = this._accessConfig();
    const payload = {
      sub: userId,
      tenantId,
      role,
      scopes: scopes || []
    };

    return jwt.sign(payload, cfg.accessSecret, {
      expiresIn: cfg.accessExpiresInSeconds,
      issuer: cfg.issuer,
      audience: cfg.audience
    });
  }

  verifyAccessToken(token) {
    const cfg = this._accessConfig();
    try {
      const payload = jwt.verify(token, cfg.accessSecret, {
        issuer: cfg.issuer,
        audience: cfg.audience
      });
      return payload;
    } catch (err) {
      err.statusCode = 401;
      throw err;
    }
  }

  signRefreshToken({ userId, tenantId, role, scopes }) {
    const cfg = this._refreshConfig();
    const payload = {
      sub: userId,
      tenantId,
      role,
      scopes: scopes || []
    };

    return jwt.sign(payload, cfg.refreshSecret, {
      expiresIn: cfg.refreshExpiresInSeconds,
      issuer: cfg.issuer,
      audience: cfg.audience
    });
  }

  verifyRefreshToken(token) {
    const cfg = this._refreshConfig();
    try {
      const payload = jwt.verify(token, cfg.refreshSecret, {
        issuer: cfg.issuer,
        audience: cfg.audience
      });
      return payload;
    } catch (err) {
      err.statusCode = 401;
      throw err;
    }
  }
}

module.exports = JwtStrategy;
