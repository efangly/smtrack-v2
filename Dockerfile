# syntax=docker/dockerfile:1

# ---------- 1) deps: ติดตั้ง dependencies อย่างเดียว (cache layer แยก) ----------
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci

# ---------- 2) builder: build Next.js เป็น standalone ----------
FROM node:24-alpine AS builder
WORKDIR /app

# NEXT_PUBLIC_* ถูก inline ตอน build ต้องส่งเป็น build arg ไม่ใช่ runtime env
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_AUTH_API_BASE_URL
ARG NEXT_PUBLIC_AUTH_SYNC_ACTIVE
ARG NEXT_PUBLIC_DEVICE_IMAGE_BASE_URL
ARG NEXT_PUBLIC_ENABLED_PRODUCTS
ARG NEXT_PUBLIC_LEGACY_API_BASE_URL
ARG NEXT_PUBLIC_LEGACY_WRITES_ENABLED
ARG NEXT_PUBLIC_SITE_URL
ARG APP_VERSION
# TLOG_API_BASE_URL เป็น env ตอนรัน (server เท่านั้น) ไม่ใช่ build arg
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL \
    NEXT_PUBLIC_AUTH_API_BASE_URL=$NEXT_PUBLIC_AUTH_API_BASE_URL \
    NEXT_PUBLIC_AUTH_SYNC_ACTIVE=$NEXT_PUBLIC_AUTH_SYNC_ACTIVE \
    NEXT_PUBLIC_DEVICE_IMAGE_BASE_URL=$NEXT_PUBLIC_DEVICE_IMAGE_BASE_URL \
    NEXT_PUBLIC_ENABLED_PRODUCTS=$NEXT_PUBLIC_ENABLED_PRODUCTS \
    NEXT_PUBLIC_LEGACY_API_BASE_URL=$NEXT_PUBLIC_LEGACY_API_BASE_URL \
    NEXT_PUBLIC_LEGACY_WRITES_ENABLED=$NEXT_PUBLIC_LEGACY_WRITES_ENABLED \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    APP_VERSION=$APP_VERSION \
    NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- 3) runner: image สุดท้าย เอาเฉพาะ standalone output ----------
FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3100 \
    HOSTNAME=0.0.0.0

RUN addgroup -g 1001 -S nodejs && adduser -u 1001 -S nextjs -G nodejs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3100

CMD ["node", "server.js"]
