class EmailJobService {
  constructor({ rabbitChannel, logger }) {
    this.rabbitChannel = rabbitChannel;
    this.logger = logger;

    if (!this.rabbitChannel) {
      const error = new Error('EmailJobService initialised without RabbitMQ channel');
      error.statusCode = 500;
      throw error;
    }

    this.queueName = 'jobs.email';
  }

  async enqueueWelcomeEmail({ tenantId, to, template, context }) {
    const payload = {
      type: 'welcome',
      tenantId,
      to,
      template: template || 'welcome',
      context: context || {},
      createdAt: new Date().toISOString()
    };

    await this.rabbitChannel.assertQueue(this.queueName, {
      durable: true
    });

    const ok = this.rabbitChannel.sendToQueue(
      this.queueName,
      Buffer.from(JSON.stringify(payload)),
      { persistent: true }
    );

    if (!ok) {
      if (this.logger && this.logger.warn) {
        this.logger.warn({ tenantId, to }, 'Failed to enqueue welcome email job');
      }
    } else if (this.logger && this.logger.info) {
      this.logger.info({ tenantId, to }, 'Enqueued welcome email job');
    }
  }
}

module.exports = EmailJobService;
