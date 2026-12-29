# syntax=docker/dockerfile:1

FROM node:24-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN npm install -g pnpm@11.5.1
WORKDIR /app

# Copy workspace manifests first so dependency installs stay cached across source edits.
# All importers from pnpm-lock.yaml must exist for --frozen-lockfile to succeed.
FROM base AS manifests
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/server/package.json ./apps/server/
COPY apps/web/package.json ./apps/web/
COPY packages/aegis/package.json ./packages/aegis/
COPY packages/auth/package.json ./packages/auth/
COPY packages/config/package.json ./packages/config/
COPY packages/db/package.json ./packages/db/
COPY packages/dependency-injection/package.json ./packages/dependency-injection/
COPY packages/domain/package.json ./packages/domain/
COPY packages/jobs/package.json ./packages/jobs/
COPY packages/ui/package.json ./packages/ui/

# Install dev + prod deps for `server` and its workspace dependencies, then bundle with tsdown.
# --ignore-scripts skips the root postinstall (which also runs codegen for apps/web).
FROM manifests AS builder
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts --store-dir=/pnpm/store --filter server...

COPY tsconfig.json ./
COPY apps/server ./apps/server
COPY packages ./packages

RUN pnpm --filter server run env:generate && pnpm --filter server run build

# Install production-only dependencies for the runtime image.
FROM manifests AS prod-deps
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts --prod --store-dir=/pnpm/store --filter server...

FROM node:24-slim AS runner
ENV NODE_ENV=production

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app/apps/server

COPY --from=prod-deps --chown=node:node /app/node_modules /app/node_modules
COPY --from=prod-deps --chown=node:node /app/apps/server/node_modules /app/apps/server/node_modules
COPY --from=builder --chown=node:node /app/apps/server/dist /app/apps/server/dist
COPY --chown=node:node apps/server/package.json /app/apps/server/package.json
COPY --chown=node:node apps/server/.env.schema /app/apps/server/.env.schema

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:${PORT:-3000}/health || exit 1

CMD ["node", "dist/index.mjs"]
