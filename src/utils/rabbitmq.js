const amqp = require('amqplib');

let connection = null;
let channel = null;

async function initRabbitMQ({ config, logger }) {
  if (connection && channel) {
    return { connection, channel };
  }

  const url = config.rabbitmq && config.rabbitmq.url;
  if (!url) {
    if (logger && logger.info) {
      logger.info('RabbitMQ URL not configured; skipping RabbitMQ initialisation');
    }
    return null;
  }

  try {
    connection = await amqp.connect(url);
    channel = await connection.createChannel();

    if (logger && logger.info) {
      logger.info('RabbitMQ connection and channel initialised');
    }

    return { connection, channel };
  } catch (err) {
    if (logger && logger.error) {
      logger.error({ err }, 'Failed to initialise RabbitMQ connection');
    }
    throw err;
  }
}

function getRabbitMQ() {
  if (!connection || !channel) {
    const error = new Error('RabbitMQ has not been initialised');
    error.statusCode = 500;
    throw error;
  }
  return { connection, channel };
}

async function closeRabbitMQ(logger) {
  try {
    if (channel) {
      await channel.close();
      channel = null;
    }
    if (connection) {
      await connection.close();
      connection = null;
    }
    if (logger && logger.info) {
      logger.info('RabbitMQ connection closed');
    }
  } catch (err) {
    if (logger && logger.error) {
      logger.error({ err }, 'Failed during RabbitMQ shutdown');
    }
  }
}

module.exports = {
  initRabbitMQ,
  getRabbitMQ,
  closeRabbitMQ
};
