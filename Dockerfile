# Multi-tenant SaaS backend - production Docker image

FROM node:18-alpine

WORKDIR /app

# Install dependencies first for better caching
COPY package*.json ./
RUN npm ci --omit=dev

# Copy application source
COPY src ./src
COPY scripts ./scripts
COPY jest.config.js ./jest.config.js

ENV NODE_ENV=production
ENV APP_PORT=3000
EXPOSE 3000

CMD ["node", "src/server.js"]
