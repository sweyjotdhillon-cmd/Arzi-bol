# Finding A5-3: Explicit linux/amd64 platform prevents Wrangler from running in
# slow QEMU emulation mode on Apple Silicon (M1/M2/M3) Macs.
# Stage 1: Build frontend assets so ASSETS binding is always populated
FROM --platform=linux/amd64 node:22-bookworm-slim AS frontend-builder

WORKDIR /app/frontend
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Cloudflare Wrangler local runtime (Debian/glibc for workerd)
FROM --platform=linux/amd64 node:22-bookworm-slim AS runner

WORKDIR /app

ENV CI=true \
    WRANGLER_SEND_METRICS=false

RUN npm install -g wrangler@4

COPY wrangler.jsonc ./wrangler.jsonc
COPY worker/index.ts ./worker/index.ts
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

EXPOSE 8788

CMD ["wrangler", "dev", "--config", "wrangler.jsonc", "--ip", "0.0.0.0", "--port", "8788"]
