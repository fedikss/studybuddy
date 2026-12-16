# Хостинг StudyBuddy

GitHub Pages умеет отдавать только статические файлы, а StudyBuddy — это три Node.js-сервиса,
база SQLite и WebSocket для звонков. Поэтому для живой демо-версии используется бесплатный
контейнерный хостинг [Render](https://render.com), а не Pages.

## Как устроено

На бесплатном тарифе доступен один контейнер, поэтому используется образ «всё в одном»
(`deploy/Dockerfile`):

```
Render (HTTPS, домен *.onrender.com)
        │  $PORT
        ▼
  gateway ── отдаёт собранный фронтенд, /api и /ws (сигналинг WebRTC)
     ├──► auth-service  127.0.0.1:4001  (SQLite /data/auth.sqlite)
     └──► core-service  127.0.0.1:4002  (SQLite /data/core.sqlite)
```

Код сервисов образ берёт из их репозиториев на GitHub (аргумент `REF`, по умолчанию `develop`),
поэтому Render собирает всё из одного репозитория `studybuddy`. `deploy/start.mjs` запускает
три процесса; если один падает, контейнер перезапускается.

Полноценная схема с отдельными контейнерами и nginx — `docker-compose.prod.yml` (для своего сервера/VPS).

## Развёртывание (один раз, ~5 минут)

1. Войти на https://render.com через аккаунт GitHub.
2. **New → Blueprint**, выбрать репозиторий `fedikss/studybuddy`.
3. Render прочитает `render.yaml`, сам сгенерирует секреты `INTERNAL_KEY`, `AUTH_SECRET`, `TURN_SECRET`
   и соберёт образ. Через 3–5 минут сайт доступен по адресу вида `https://studybuddy-xxxx.onrender.com`.
4. Дальше каждый merge в `develop` автоматически пересобирает и выкладывает сайт (`autoDeploy`).

## Ограничения бесплатного тарифа

- Сервис «засыпает» после 15 минут без запросов; первое открытие после сна занимает ~30–60 секунд.
- Диск не постоянный: при перезапуске или новой выкладке база возвращается к демо-данным
  (демо-аккаунты: `alina@edu.hse.ru` / `studybuddy1`, `admin@studybuddy.ru` / `admin12345`).
  Для постоянных данных нужен платный диск Render (`disk` в `render.yaml`, монтировать в `/data`).
- TURN-сервера нет: звонки идут через STUN, поэтому между некоторыми сетями (строгий NAT,
  мобильные операторы) видео может не соединиться. Решение — свой coturn (см. `docker-compose.prod.yml`).

## Проверка образа локально

```bash
docker build -f deploy/Dockerfile --build-arg REF=develop -t studybuddy-all .
docker run --rm -p 8080:10000 -e INTERNAL_KEY=k -e AUTH_SECRET=s studybuddy-all
# http://localhost:8080
```
