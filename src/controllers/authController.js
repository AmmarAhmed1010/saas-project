class AuthController {
  constructor({ authService }) {
    this.authService = authService;
  }

  async login(request) {
    const { email, password } = request.body;
    const tenant = request.tenant;

    return this.authService.loginWithPassword({ email, password, tenant });
  }

  async refresh(request) {
    const { refreshToken } = request.body;
    const tenant = request.tenant;

    const tokens = await this.authService.refreshTokens({ refreshToken, tenant });
    return { tokens };
  }
}

module.exports = AuthController;
