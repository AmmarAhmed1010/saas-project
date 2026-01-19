module.exports = {
  login: {
    description: 'Tenant-scoped email/password login',
    tags: ['auth'],
    body: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string', minLength: 6 }
      }
    },
    response: {
      200: {
        type: 'object',
        properties: {
          user: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              email: { type: 'string', format: 'email' },
              role: { type: 'string' },
              scopes: {
                type: 'array',
                items: { type: 'string' }
              }
            },
            required: ['id', 'email', 'role']
          },
          tokens: {
            type: 'object',
            properties: {
              accessToken: { type: 'string' },
              refreshToken: { type: 'string' },
              tokenType: { type: 'string' }
            },
            required: ['accessToken', 'refreshToken', 'tokenType']
          }
        },
        required: ['user', 'tokens']
      }
    }
  },
  refresh: {
    description: 'Rotate access/refresh token pair',
    tags: ['auth'],
    body: {
      type: 'object',
      required: ['refreshToken'],
      properties: {
        refreshToken: { type: 'string', minLength: 10 }
      }
    },
    response: {
      200: {
        type: 'object',
        properties: {
          tokens: {
            type: 'object',
            properties: {
              accessToken: { type: 'string' },
              refreshToken: { type: 'string' },
              tokenType: { type: 'string' }
            },
            required: ['accessToken', 'refreshToken', 'tokenType']
          }
        },
        required: ['tokens']
      }
    }
  }
};
