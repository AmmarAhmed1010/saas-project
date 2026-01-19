class HealthService {
  constructor({ config }) {
    this.config = config;
  }

  async getHealth() {
    return {
      status: 'ok',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      version: this.config.app.version
    };
  }
}

module.exports = HealthService;
