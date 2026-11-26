# syntax=docker/dockerfile:1

# ---- deps: install production dependencies only ----
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ---- runtime: small image, non-root user, no build tools ----
FROM node:22-alpine
ENV NODE_ENV=production \
    PORT=3000
WORKDIR /app

# tini forwards signals properly so SIGTERM reaches node
RUN apk add --no-cache tini

COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node src/ ./src/

USER node
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD ["node", "src/healthcheck.js"]

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "src/server.js"]
