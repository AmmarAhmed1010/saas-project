const fs = require('fs');
const path = require('path');
const { createLogger, format, transports } = require('winston');

function ensureLogDirectory() {
  const logDir = path.join(process.cwd(), 'logs');
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }
  return logDir;
}

function buildLogger(config) {
  const logDir = ensureLogDirectory();
  const level = (config && config.logger && config.logger.level) || 'info';

  // Winston is the primary logger for the application; Fastify's own logger is disabled
  // so that all logs (including HTTP logs added later) go through a single pipeline.
  return createLogger({
    level,
    format: format.combine(
      format.timestamp(),
      format.errors({ stack: true }),
      format.splat(),
      format.json()
    ),
    defaultMeta: { service: 'saas-backend' },
    transports: [
      new transports.Console({
        format: format.combine(
          format.colorize(),
          format.printf((info) => {
            return `${info.timestamp} [${info.level}] ${info.message}`;
          })
        )
      }),
      new transports.File({
        filename: path.join(logDir, 'app.log'),
        maxsize: 10 * 1024 * 1024,
        maxFiles: 5
      })
    ]
  });
}

module.exports = {
  createLogger: buildLogger
};
