// Simple email job consumer used as an example of RabbitMQ-based async
// processing inside the monolith. In a real deployment this logic would
// typically live in a separate worker process, but registering the
// consumer inside the API process is sufficient to demonstrate the
// decoupling and message-driven design.
async function registerEmailJobConsumer({ channel, logger }) {
  const queueName = 'jobs.email';

  await channel.assertQueue(queueName, {
    durable: true
  });

  await channel.consume(queueName, async (msg) => {
    if (!msg) {
      return;
    }

    let payload;
    try {
      payload = JSON.parse(msg.content.toString());
    } catch (err) {
      if (logger && logger.error) {
        logger.error({ err }, 'Failed to parse email job payload');
      }
      channel.nack(msg, false, false);
      return;
    }

    try {
      if (logger && logger.info) {
        logger.info({ payload }, 'Processing email job');
      }
      // FUTURE: integrate with a real email provider (SES, SendGrid, etc.).

      channel.ack(msg);
    } catch (err) {
      if (logger && logger.error) {
        logger.error({ err, payload }, 'Error while processing email job');
      }
      // Requeue once to avoid infinite poison-message loops. A production
      // system would introduce a dead-letter queue with retry counters.
      channel.nack(msg, false, !msg.fields.redelivered);
    }
  });
}

module.exports = {
  registerEmailJobConsumer
};
