// Authorization strategy that implements per-tenant RBAC using a simple
// role hierarchy and scope-based permissions. In many real systems this
// would be backed by database tables, but starting with an in-memory
// mapping keeps the boilerplate focused and easy to extend.
class AuthorizationStrategy {
  constructor() {
    this.roleRank = {
      user: 1,
      editor: 2,
      admin: 3
    };
  }

  _hasSufficientRole(userRole, allowedRoles) {
    if (!allowedRoles || allowedRoles.length === 0) {
      return true;
    }
    if (!userRole) return false;

    const userRank = this.roleRank[userRole] || 0;
    let minRequired = Infinity;
    for (const role of allowedRoles) {
      const rank = this.roleRank[role] || 0;
      if (rank < minRequired) {
        minRequired = rank;
      }
    }

    return userRank >= minRequired;
  }

  _hasScopes(userScopes, requiredScopes) {
    if (!requiredScopes || requiredScopes.length === 0) {
      return true;
    }
    if (!userScopes || userScopes.length === 0) {
      return false;
    }

    if (userScopes.includes('*')) {
      return true;
    }

    return requiredScopes.every((scope) => userScopes.includes(scope));
  }

  authorize({ user, allowedRoles, requiredScopes }) {
    if (!user) {
      const error = new Error('Authentication required');
      error.statusCode = 401;
      throw error;
    }

    if (!this._hasSufficientRole(user.role, allowedRoles)) {
      const error = new Error('Insufficient role');
      error.statusCode = 403;
      throw error;
    }

    if (!this._hasScopes(user.scopes || [], requiredScopes)) {
      const error = new Error('Insufficient scope');
      error.statusCode = 403;
      throw error;
    }
  }
}

module.exports = AuthorizationStrategy;
