// Session plugin that wires Redis-backed sessions into Fastify.
//
// Responsibilities:
// - On incoming requests, read the configured session cookie and, if
//   present, load the session from Redis and attach it to request.session.
// - Expose reply.setSession(payload) and reply.clearSession() helpers so
//   controllers can create / terminate sessions for stateful flows.
async function sessionPlugin(fastify) {
  const config = fastify.config;

  fastify.decorateRequest('session', null);
  fastify.decorateReply('setSession', null);
  fastify.decorateReply('clearSession', null);

  fastify.addHook('onRequest', async (request, reply) => {
    const cookieName = config.session.cookieName;
    const sessionId = request.cookies && request.cookies[cookieName];
    if (!sessionId) {
      return;
    }

    if (!request.diScope) {
      const error = new Error('Awilix DI scope not initialised on request');
      error.statusCode = 500;
      throw error;
    }

    const scope = request.diScope;
    const sessionService = scope.resolve('sessionService');

    const tenant = request.tenant || null;
    const tenantId = tenant ? tenant.id : 'global';

    const session = await sessionService.getSession({ tenantId, sessionId });
    request.session = session;
  });

  fastify.decorateReply('setSession', async function setSession(payload) {
    const request = this.request;
    const scope = request.diScope;
    const sessionService = scope.resolve('sessionService');

    const tenant = request.tenant || null;
    const tenantId = tenant ? tenant.id : 'global';

    const { id, ttlSeconds } = await sessionService.createSession({
      tenantId,
      user: payload.user,
      data: payload.data || {}
    });

    const cookieName = config.session.cookieName;
    this.setCookie(cookieName, id, {
      path: '/',
      httpOnly: true,
      secure: config.env === 'production',
      sameSite: 'lax',
      maxAge: ttlSeconds
    });

    return id;
  });

  fastify.decorateReply('clearSession', async function clearSession() {
    const request = this.request;
    const scope = request.diScope;
    const sessionService = scope.resolve('sessionService');

    const tenant = request.tenant || null;
    const tenantId = tenant ? tenant.id : 'global';

    const cookieName = config.session.cookieName;
    const sessionId = request.cookies && request.cookies[cookieName];
    if (sessionId) {
      await sessionService.destroySession({ tenantId, sessionId });
    }

    this.clearCookie(cookieName, { path: '/' });
  });
}

module.exports = sessionPlugin;
