// FUTURE: Google OAuth2 integration.
//
// This strategy defines the interface that the rest of the system will
// rely on, without coupling to any particular OAuth client library.
// A concrete implementation can later be provided that calls Google
// endpoints and maps profile data into the tenant-scoped user model.
class GoogleOAuthStrategy {
  constructor({ config, logger }) {
    this.config = config;
    this.logger = logger;
  }

  // Exchange an authorization code for tokens and either create or fetch
  // the corresponding tenant user account.
  //
  // Expected return shape:
  //   { user, tokens }
  // where `user` is the safe user profile and `tokens` is the standard
  // access/refresh token pair issued by AuthService/JwtStrategy.
  async loginOrRegister(/* { code, redirectUri, tenant } */) {
    throw new Error('FUTURE: implement Google OAuth2 flow');
  }
}

module.exports = GoogleOAuthStrategy;
