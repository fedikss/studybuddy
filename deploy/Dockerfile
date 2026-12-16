# Образ «всё в одном» для бесплатного хостинга (Render и подобные), где доступен один контейнер.
# Внутри: auth-service (4001) и core-service (4002) на localhost, шлюз на $PORT отдаёт API, WebSocket и собранный фронтенд.
# Код сервисов берётся из их репозиториев на GitHub (ветка REF), поэтому образ собирается из одного репозитория studybuddy.
#   docker build -f deploy/Dockerfile --build-arg REF=develop -t studybuddy-all .
ARG REF=develop
ARG OWNER=fedikss

FROM node:22-alpine AS src
ARG REF
ARG OWNER
RUN apk add --no-cache git
WORKDIR /src
# Список веток каждого репозитория: при новом коммите он меняется, и Docker не берёт клон из кэша.
# Без этого автодеплой (без очистки кэша) собрал бы старую версию кода.
ADD https://github.com/$OWNER/studybuddy-auth-service.git/info/refs?service=git-upload-pack /tmp/refs/auth
ADD https://github.com/$OWNER/studybuddy-core-service.git/info/refs?service=git-upload-pack /tmp/refs/core
ADD https://github.com/$OWNER/studybuddy-gateway.git/info/refs?service=git-upload-pack /tmp/refs/gateway
ADD https://github.com/$OWNER/studybuddy-frontend.git/info/refs?service=git-upload-pack /tmp/refs/frontend
RUN for repo in auth-service core-service gateway frontend; do \
      git clone --depth 1 --branch "$REF" "https://github.com/$OWNER/studybuddy-$repo.git" "$repo" || exit 1; \
    done

FROM node:22-alpine AS web
WORKDIR /web
COPY --from=src /src/frontend/package.json /src/frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY --from=src /src/frontend ./
RUN npm run build

FROM node:22-alpine
ENV NODE_ENV=production PORT=10000 DATA_DIR=/data STATIC_DIR=/app/frontend
WORKDIR /app
COPY --from=src /src/auth-service ./auth
COPY --from=src /src/core-service ./core
COPY --from=src /src/gateway ./gateway
COPY --from=web /web/dist ./frontend
COPY deploy/start.mjs ./start.mjs
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 10000
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:${PORT}/health || exit 1
CMD ["node", "start.mjs"]
