class HealthController {
  constructor({ healthService }) {
    this.healthService = healthService;
  }

  async getHealth() {
    return this.healthService.getHealth();
  }
}

module.exports = HealthController;
