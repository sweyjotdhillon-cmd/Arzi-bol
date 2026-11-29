FROM node:22-alpine

WORKDIR /app

RUN npm install -g wrangler

COPY wrangler.jsonc ./wrangler.jsonc
COPY worker/index.ts ./worker/index.ts
RUN mkdir -p /app/frontend/dist

EXPOSE 8788

CMD ["wrangler", "dev", "--config", "wrangler.jsonc", "--local", "--port", "8788", "--ip", "0.0.0.0"]
