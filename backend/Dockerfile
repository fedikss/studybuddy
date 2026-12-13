# Один Dockerfile на все сервисы бэкенда (нулевые зависимости: только Node.js).
# Сборка:  docker build -f backend/Dockerfile --build-arg SERVICE=auth-service -t studybuddy-auth backend
FROM node:22-alpine

ARG SERVICE
ENV SERVICE=${SERVICE} \
    NODE_ENV=production

WORKDIR /app
COPY shared ./shared
COPY ${SERVICE} ./${SERVICE}
RUN mkdir -p /data && chown node:node /data

USER node
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT:-3000}/health || exit 1

CMD ["sh", "-c", "node ${SERVICE}/src/index.js"]
