# Production image — multi-stage build, pinned pnpm, non-root runtime user.
#
# Database migrations are NOT run automatically on container start (a
# container restart must never silently alter the schema). Run migrations as
# an explicit, separate step before switching traffic to a new release, using
# this same image:
#   docker run --rm --env-file api/.env <image> pnpm exec prisma migrate deploy
# (or `just migrate-deploy IMAGE=<image>` — see justfile)
#
# NOT YET VALIDATED with a live `docker build` in this environment (no
# working Docker engine available here) — before first production use,
# build the image and smoke-test both `pnpm exec prisma migrate deploy`
# and a real PDF export (proposal-pdf.service.ts), which is the part most
# likely to need adjusting the chromium-browser path below for the actual
# Alpine version pulled by `node:22-alpine` at build time.

FROM node:22-alpine AS deps
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@11.9.0 --activate
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json ./
COPY bootstrap.ts ./bootstrap.ts
RUN pnpm install --frozen-lockfile --ignore-scripts

FROM deps AS builder
COPY nest-cli.json tsconfig.json tsconfig.build.json ./
COPY src ./src
COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts
RUN pnpm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
# proposal-pdf.service.ts / tasks-pdf.service.ts call puppeteer.launch() with
# no executablePath, relying on a downloaded Chromium — --ignore-scripts
# below skips that download (and it doesn't run reliably on musl/Alpine
# anyway), so install Alpine's own Chromium build and point Puppeteer at it.
ENV PUPPETEER_SKIP_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
RUN apk add --no-cache chromium nss freetype harfbuzz ca-certificates ttf-freefont \
  && corepack enable && corepack prepare pnpm@11.9.0 --activate \
  && addgroup -S app && adduser -S app -G app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod --ignore-scripts && pnpm store prune
COPY --from=builder /app/dist ./dist
COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts
# Local-disk upload fallback (see BlobStorageService) needs a writable dir
# owned by the non-root runtime user; production should set
# BLOB_READ_WRITE_TOKEN and leave ALLOW_LOCAL_UPLOADS unset instead.
RUN mkdir -p uploads && chown -R app:app /app
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:'+(process.env.PORT||3000)+'/', r => process.exit(r.statusCode < 500 ? 0 : 1)).on('error', () => process.exit(1))"
CMD ["node", "dist/main.js"]
