// FUTURE: GitHub OAuth2 integration.
class GitHubOAuthStrategy {
  constructor({ config, logger }) {
    this.config = config;
    this.logger = logger;
  }

  async loginOrRegister(/* { code, redirectUri, tenant } */) {
    throw new Error('FUTURE: implement GitHub OAuth2 flow');
  }
}

module.exports = GitHubOAuthStrategy;
