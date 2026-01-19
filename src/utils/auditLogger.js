const fs = require('fs');
const path = require('path');
const { createLogger, format, transports } = require('winston');

function ensureAuditLogDirectory() {
  const logDir = path.join(process.cwd(), 'logs');
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }
  return logDir;
}

function createAuditLogger(config) {
  const logDir = ensureAuditLogDirectory();

  return createLogger({
    level: 'info',
    format: format.combine(
      format.timestamp(),
      format.json()
    ),
    defaultMeta: { service: 'saas-backend', channel: 'audit' },
    transports: [
      new transports.File({
        filename: path.join(logDir, 'audit.log'),
        maxsize: 10 * 1024 * 1024,
        maxFiles: 10
      })
    ]
  });
}

module.exports = {
  createAuditLogger
};
