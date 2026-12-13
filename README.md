# StudyBuddy

Платформа взаимного обучения студентов: находишь партнёра, которому можешь помочь, и который поможет тебе, записываешься на занятие, общаешься в комнате и оставляешь отзыв. Система состоит из **трёх бэкенд-сервисов** и **React-фронтенда**; разработка идёт в личных sandbox-ветках, прод — ветка `main`.

## Архитектура

```
Браузер ─► frontend (React + Vite, nginx) ─► gateway :3000 ─┬─► auth-service :4001   (учётные записи, токены)
                                                            └─► core-service :4002   (профили, поиск, занятия, чат, отзывы, админка)
                                         core ──► auth (блокировка пользователей)
```

Каждый сервис — **отдельный проект (папка)** в этом репозитории: свой код, тесты, README и Dockerfile.

| Проект | Что делает |
|---|---|
| [`frontend/`](frontend) | веб-интерфейс: 11 экранов по макетам Figma (ЛР5) |
| [`gateway/`](gateway) | API-шлюз: единственная точка входа, проверка токена, проксирование в core, ограничение частоты входа |
| [`auth-service/`](auth-service) | аутентификация: регистрация, вход (scrypt + подписанный токен), проверка токена, блокировка доступа |
| [`core-service/`](core-service) | основная логика: профили, подбор партнёров, календарь, занятия, чат, отзывы, жалобы, модерация |
| [`shared/`](shared) | общий код сервисов: HTTP-каркас, клиент «сервис — сервис», хранилище, демо-данные |

Подробнее: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Быстрый старт

Нужен Node.js 20+. У бэкенда нет внешних зависимостей, зависимости есть только у фронтенда.

```bash
npm run dev                        # auth :4001, core :4002, gateway :3000 с автоперезапуском
cd frontend && npm install && npm run dev    # фронтенд на http://localhost:5173 (/api → шлюз)
```

Или без отдельного dev-сервера: `cd frontend && npm install && npm run build`, затем `npm start` — шлюз сам раздаст сайт на http://localhost:3000.

Через Docker: `docker compose up --build` → http://localhost:3000.

Демо-вход: `alina@edu.hse.ru` / `studybuddy1`, администратор: `admin@studybuddy.ru` / `admin12345`.

## Проверки

```bash
npm run lint                                   # линтер бэкенда
npm test                                       # тесты сервисов + интеграционные (все три сервиса вместе)
cd frontend && npm test && npm run build       # тесты и сборка фронтенда
```

## Конфигурация

См. [.env.example](.env.example) и [docs/CONFIG_AND_RELEASES.md](docs/CONFIG_AND_RELEASES.md). Главное:

| Переменная | Где | Назначение |
|---|---|---|
| `INTERNAL_KEY` | все сервисы | ключ «сервис — сервис»; без него внутренние маршруты закрыты. В production обязателен |
| `AUTH_SECRET` | auth | секрет подписи токенов. В production обязателен |
| `AUTH_URL`, `CORE_URL` | core, gateway | адреса сервисов |
| `DATA_FILE` | auth, core | JSON-файл для сохранения данных (без него данные живут в памяти) |
| `PORT` | все | порт сервиса |

## Как мы работаем с Git

Сервисы — это проекты (папки), а не ветки. У каждого участника **одна** личная ветка `sandbox/<роль>-<номер>` (`backend-1`, `backend-2`, `frontend-1`, `frontend-2`, `devops-1`); в `main` (прод) вливаются только они — через Pull Request с проверками CI. Регламент: [docs/SANDBOX_WORKFLOW.md](docs/SANDBOX_WORKFLOW.md). Новая песочница: `npm run new-sandbox -- frontend 3`.

CI/CD ([.github/workflows](.github/workflows)): `ci.yml` — линтер, тесты (Node 20 и 22), фронтенд, сборка, Docker-образы; `cd.yml` — после слияния в `main` публикует образы в GHCR и (если включено) выкладывает на сервер; `release.yml` — релиз по тегу `vX.Y.Z`; `branch-policy.yml` — в `main` только из `sandbox/*` и `hotfix/*`.

## Версии

См. [CHANGELOG.md](CHANGELOG.md). Версионирование — SemVer. Jira: проект SAM1.
