# Build from the repository root:  docker build -f backend/Dockerfile -t ratey-backend .
# syntax=docker/dockerfile:1.7

FROM node:22-bookworm-slim AS base
ENV NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# ---- dependencies (all workspaces share one lockfile) ----
FROM base AS deps
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY db/package.json db/
COPY frontend/package.json frontend/
RUN npm ci --workspace backend --workspace db --include-workspace-root

# ---- build ----
FROM deps AS build
COPY db ./db
COPY backend ./backend
RUN npm run generate -w db && npm run build -w backend \
 && npm prune --omit=dev --workspace backend --workspace db --include-workspace-root

# ---- runtime ----
FROM base AS runtime
ENV NODE_ENV=production PORT=3001
RUN groupadd -g 10002 ratey && useradd -u 10002 -g ratey -d /app -M -s /usr/sbin/nologin ratey
COPY --from=build --chown=ratey:ratey /app/node_modules ./node_modules
COPY --from=build --chown=ratey:ratey /app/package.json ./package.json
COPY --from=build --chown=ratey:ratey /app/db ./db
COPY --from=build --chown=ratey:ratey /app/backend/package.json ./backend/package.json
COPY --from=build --chown=ratey:ratey /app/backend/dist ./backend/dist
USER 10002
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
WORKDIR /app/backend
CMD ["node", "dist/main.js"]
