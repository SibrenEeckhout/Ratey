# Build from the repository root:  docker build -f frontend/Dockerfile -t ratey-frontend .
# syntax=docker/dockerfile:1.7

FROM node:22-bookworm-slim AS base
ENV NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY db/package.json db/
COPY frontend/package.json frontend/
RUN npm ci --workspace frontend --include-workspace-root

FROM deps AS build
# NEXT_PUBLIC_* values are inlined at build time.
ARG NEXT_PUBLIC_API_URL=/api/v1
ARG NEXT_PUBLIC_STORAGE_PUBLIC_URL
# "true" allows next/image to fetch from private IPs (LAN-only deployments)
ARG NEXT_IMAGE_ALLOW_LOCAL_IP=false
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_STORAGE_PUBLIC_URL=$NEXT_PUBLIC_STORAGE_PUBLIC_URL \
    NEXT_IMAGE_ALLOW_LOCAL_IP=$NEXT_IMAGE_ALLOW_LOCAL_IP \
    NODE_ENV=production
COPY frontend ./frontend
RUN npm run build -w frontend

FROM base AS runtime
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
RUN groupadd -g 10002 ratey && useradd -u 10002 -g ratey -d /app -M -s /usr/sbin/nologin ratey
COPY --from=build --chown=ratey:ratey /app/frontend/.next/standalone ./
COPY --from=build --chown=ratey:ratey /app/frontend/.next/static ./frontend/.next/static
COPY --from=build --chown=ratey:ratey /app/frontend/public ./frontend/public
USER 10002
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/manifest.webmanifest').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "frontend/server.js"]
