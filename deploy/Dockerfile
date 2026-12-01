# syntax=docker/dockerfile:1
# Single Vectora OS image: NestJS server (api + mcp + worker by ROLE) and the Angular web build.
# Build from the repository root: docker build -f deploy/Dockerfile .

ARG NODE_IMAGE=node:26-bookworm-slim
ARG PNPM_VERSION=12.25.1

FROM ${NODE_IMAGE} AS build
ARG PNPM_VERSION
RUN npm install -g pnpm@${PNPM_VERSION}
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm nx run-many -t build -p server web --configuration=production \
 && pnpm nx run server:prune

FROM ${NODE_IMAGE} AS runtime
ARG PNPM_VERSION
RUN npm install -g pnpm@${PNPM_VERSION}
ENV NODE_ENV=production \
    PORT=8080 \
    ROLE=all
WORKDIR /app
COPY --from=build /repo/apps/server/dist ./
RUN pnpm install --prod --frozen-lockfile
COPY --from=build /repo/dist/apps/web/browser ./public
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:8080/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "main.js"]
