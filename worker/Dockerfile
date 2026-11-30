# Finding A5-3: Explicit linux/amd64 platform prevents Wrangler from running in
# slow QEMU emulation mode on Apple Silicon (M1/M2/M3) Macs.
FROM --platform=linux/amd64 node:22-alpine

WORKDIR /app

RUN npm install -g wrangler

COPY wrangler.jsonc ./wrangler.jsonc
COPY worker/index.ts ./worker/index.ts
RUN mkdir -p /app/frontend/dist

EXPOSE 8788

CMD ["wrangler", "dev", "--config", "wrangler.jsonc", "--local", "--port", "8788", "--ip", "0.0.0.0"]
