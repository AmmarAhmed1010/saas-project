// Fastify uses AJV under the hood. Route-level schemas ensure
// runtime validation of responses for the health endpoint.
module.exports = {
  getHealth: {
    description: 'Health check for the API',
    tags: ['system'],
    response: {
      200: {
        type: 'object',
        properties: {
          status: { type: 'string' },
          uptime: { type: 'number' },
          timestamp: { type: 'string', format: 'date-time' },
          version: { type: 'string' }
        },
        required: ['status', 'uptime', 'timestamp', 'version']
      }
    }
  }
};
