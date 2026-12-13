# Архитектура StudyBuddy 2.0

Каждый сервис живёт в своём репозитории (`studybuddy-auth-service`, `studybuddy-core-service`, `studybuddy-gateway`, `studybuddy-frontend`); этот документ описывает систему целиком.

## Сервисы и порты

| Сервис | Порт | Хранит | Доступ |
|---|---|---|---|
| gateway | 3000 | ничего | публичный (за ним nginx/frontend) |
| auth-service | 4001 | учётные записи: id, e-mail, хеш пароля, роль, статус доступа | только gateway и core (внутренний ключ) |
| core-service | 4002 | профили, занятия, сообщения, отзывы, жалобы | только gateway (внутренний ключ + заголовки личности) |

Данные каждого сервиса лежат в его собственном JSON-файле (`DATA_FILE`). Сервисы не читают чужие данные напрямую — только через HTTP. Для перехода на БД достаточно заменить `shared/store.js` и слои `accounts.js` / `store.js` в сервисах.

## Поток запроса

1. Браузер шлёт `Authorization: Bearer <token>` на `/api/...`.
2. Шлюз спрашивает у auth `POST /internal/introspect`; если токен неверный или аккаунт заблокирован — `401`.
3. Шлюз переправляет запрос в core, **удаляя входящие** `x-user-*` и добавляя `x-user-id`, `x-user-role`, `x-internal-key`.
4. core доверяет заголовкам только при верном внутреннем ключе; напрямую из интернета core недоступен.

## Регистрация (оркестрация в шлюзе)

`POST /api/auth/register` — проверка имени, e-mail и пароля в auth (dry-run) и профиля в core → создание учётной записи в auth → создание профиля в core с тем же `id`. Если профиль не создался, учётная запись удаляется (откат). Шаг 1 формы (`step: 1`) только проверяет данные.

## Блокировка

Админ в core меняет статус пользователя или блокирует его по жалобе → core вызывает `PATCH /internal/accounts/:id` в auth → токен пользователя перестаёт проходить introspect, вход возвращает `403`. Если auth недоступен, статус в core не меняется и админ получает `502`.

## Внутренние контракты

| Вызов | Кто → кому | Тело / ответ |
|---|---|---|
| `POST /internal/introspect` | gateway → auth | `{token}` → `{active, sub, role, status}` |
| `PATCH /internal/accounts/:id` | core → auth | `{status: active\|blocked}` |
| `DELETE /internal/accounts/:id` | gateway → auth | откат регистрации |
| `POST /internal/profiles` | gateway → core | профиль + `id` аккаунта → созданный профиль |
| `POST /internal/profiles/validate` | gateway → core | профиль → `{valid, errors}` |

Публичный контракт для фронтенда не менялся: `/api/auth/*`, `/api/me`, `/api/search`, `/api/calendar`, `/api/meetings`, `/api/reviews`, `/api/reports`, `/api/admin/*`.

## Что не реализовано

- WebRTC в комнате занятия (видео партнёра — заглушка), синхронизация доски.
- Внешняя БД, подтверждение e-mail, обновление токенов (refresh).
