# auth-service

Проект «Аутентификация»: учётные записи, вход, регистрация, токены, блокировка доступа. Порт **4001**.

- Публичные маршруты (через gateway): `POST /auth/register`, `POST /auth/login`.
- Внутренние (нужен `x-internal-key`): `POST /internal/introspect`, `PATCH|DELETE /internal/accounts/:id`.
- Код: `src/server.js` (маршруты), `src/accounts.js` (хранилище), `src/token.js` (scrypt и подписанный токен).
- Запуск из корня репозитория: `npm run dev` (все сервисы) или `node auth-service/src/index.js`. Образ: `auth-service/Dockerfile`.
- Переменные: `PORT`, `AUTH_SECRET`, `INTERNAL_KEY`, `DATA_FILE`.
