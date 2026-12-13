# Сборка (контекст — корень репозитория, т.к. нужна папка shared):
#   docker build -f gateway/Dockerfile -t studybuddy-gateway .
FROM node:22-alpine

ENV NODE_ENV=production \
    PORT=3000

WORKDIR /app
COPY shared ./shared
COPY gateway ./gateway
RUN mkdir -p /data && chown node:node /data

USER node
VOLUME ["/data"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}/health || exit 1

CMD ["node", "gateway/src/index.js"]
