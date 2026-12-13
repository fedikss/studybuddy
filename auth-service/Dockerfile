# Сборка (контекст — корень репозитория, т.к. нужна папка shared):
#   docker build -f auth-service/Dockerfile -t studybuddy-auth-service .
FROM node:22-alpine

ENV NODE_ENV=production \
    PORT=4001

WORKDIR /app
COPY shared ./shared
COPY auth-service ./auth-service
RUN mkdir -p /data && chown node:node /data

USER node
VOLUME ["/data"]
EXPOSE 4001
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}/health || exit 1

CMD ["node", "auth-service/src/index.js"]
