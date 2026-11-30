# Этап 1: сборка фронтенда (React + Vite)
FROM node:22-alpine AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web ./
RUN npm run build

# Этап 2: сервер без зависимостей + собранный фронтенд
FROM node:22-alpine

WORKDIR /app
COPY package.json ./
COPY src ./src
COPY --from=web /web/dist ./public

ENV NODE_ENV=production \
    PORT=3000 \
    STATIC_DIR=/app/public
EXPOSE 3000

USER node
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}/health || exit 1

CMD ["node", "src/index.js"]
