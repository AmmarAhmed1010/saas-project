// FUTURE: Facebook OAuth2 integration.
class FacebookOAuthStrategy {
  constructor({ config, logger }) {
    this.config = config;
    this.logger = logger;
  }

  async loginOrRegister(/* { code, redirectUri, tenant } */) {
    throw new Error('FUTURE: implement Facebook OAuth2 flow');
  }
}

module.exports = FacebookOAuthStrategy;
