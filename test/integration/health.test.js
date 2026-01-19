// Integration-style test hitting the real Fastify server instance.
//
// NOTE: This test expects PostgreSQL, Redis and RabbitMQ to be
// available (e.g. via docker-compose). It is not run as part of the
// default `npm test` command; instead, execute:
//   npm run test:integration
// when the backing services are running.

const request = require('supertest');
const { buildServer } = require('../../src/server');

describe.skip('Health endpoint (integration)', () => {
  let app;

  beforeAll(async () => {
    app = await buildServer();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  test('GET /api/v1/health returns ok', async () => {
    const res = await request(app.server).get('/api/v1/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
