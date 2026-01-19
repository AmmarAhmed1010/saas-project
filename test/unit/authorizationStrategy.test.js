const AuthorizationStrategy = require('../../src/strategies/authorization');

describe('AuthorizationStrategy', () => {
  let authz;

  beforeEach(() => {
    authz = new AuthorizationStrategy();
  });

  test('allows when no roles or scopes are required', () => {
    expect(() => authz.authorize({ user: { role: 'user', scopes: [] } })).not.toThrow();
  });

  test('denies when user is missing', () => {
    expect(() => authz.authorize({ user: null, allowedRoles: ['user'] })).toThrow('Authentication required');
  });

  test('enforces role hierarchy', () => {
    const user = { role: 'editor', scopes: [] };

    expect(() => authz.authorize({ user, allowedRoles: ['user'] })).not.toThrow();
    expect(() => authz.authorize({ user, allowedRoles: ['admin'] })).toThrow('Insufficient role');
  });

  test('enforces required scopes', () => {
    const user = { role: 'admin', scopes: ['billing:read'] };

    expect(() => authz.authorize({ user, requiredScopes: ['billing:read'] })).not.toThrow();
    expect(() => authz.authorize({ user, requiredScopes: ['billing:write'] })).toThrow('Insufficient scope');
  });

  test('wildcard scope allows everything', () => {
    const user = { role: 'user', scopes: ['*'] };

    expect(() => authz.authorize({ user, requiredScopes: ['anything'] })).not.toThrow();
  });
});
