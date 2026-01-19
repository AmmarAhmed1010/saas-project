const crypto = require('crypto');

class SessionService {
  constructor({ redis, config, logger }) {
    this.redis = redis;
    this.config = config;
    this.logger = logger;

    if (!this.redis) {
      const error = new Error('SessionService initialised without Redis client');
      error.statusCode = 500;
      throw error;
    }
  }

  _sessionKey(tenantId, sessionId) {
    const tid = tenantId || 'global';
    return `sess:${tid}:${sessionId}`;
  }

  async createSession({ tenantId, user, data }) {
    const ttl = this.config.session.ttlSeconds;
    const sessionId = crypto.randomBytes(32).toString('hex');
    const key = this._sessionKey(tenantId, sessionId);

    const payload = {
      tenantId,
      user,
      data: data || {},
      createdAt: new Date().toISOString()
    };

    await this.redis.set(key, JSON.stringify(payload), 'EX', ttl);

    if (this.logger && this.logger.debug) {
      this.logger.debug({ tenantId, sessionId }, 'Created session');
    }

    return { id: sessionId, ttlSeconds: ttl };
  }

  async getSession({ tenantId, sessionId }) {
    const key = this._sessionKey(tenantId, sessionId);
    const raw = await this.redis.get(key);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw);
    } catch (err) {
      if (this.logger && this.logger.error) {
        this.logger.error({ err }, 'Failed to parse session payload from Redis');
      }
      return null;
    }
  }

  async destroySession({ tenantId, sessionId }) {
    const key = this._sessionKey(tenantId, sessionId);
    await this.redis.del(key);

    if (this.logger && this.logger.debug) {
      this.logger.debug({ tenantId, sessionId }, 'Destroyed session');
    }
  }
}

module.exports = SessionService;
