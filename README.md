# StudyBuddy

Платформа взаимного обучения студентов: находишь партнёра, которому можешь помочь и который поможет тебе, записываешься на занятие, общаешься в комнате и оставляешь отзыв.

Проект состоит из **отдельных репозиториев** (у каждого свой код, тесты, CI/CD и Docker-образ). Этот репозиторий — главный: схема системы, документация, `docker-compose`, сквозные тесты и скрипты для запуска всего вместе.

| Репозиторий | Что это | Порт |
|---|---|---|
| [studybuddy](https://github.com/fedikss/studybuddy) | главный: документы, compose, сквозные тесты | — |
| [studybuddy-frontend](https://github.com/fedikss/studybuddy-frontend) | веб-интерфейс (React + Vite, 11 экранов по макетам Figma) | 5173 (dev) / 80 (nginx) |
| [studybuddy-gateway](https://github.com/fedikss/studybuddy-gateway) | API-шлюз: единая точка входа, проверка токенов | 3000 |
| [studybuddy-auth-service](https://github.com/fedikss/studybuddy-auth-service) | аутентификация: регистрация, вход, токены, блокировка | 4001 |
| [studybuddy-core-service](https://github.com/fedikss/studybuddy-core-service) | профили, подбор партнёров, занятия, чат, отзывы, модерация | 4002 |

```
Браузер ─► frontend (nginx) ─► gateway :3000 ─┬─► auth-service :4001
                                              └─► core-service :4002 ──► auth-service (блокировка)
```

Подробнее: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Быстрый старт

Нужен Node.js 20+ и Git. Репозитории должны лежать **рядом** в одной папке.

```bash
git clone https://github.com/fedikss/studybuddy.git && cd studybuddy
npm run setup          # клонирует остальные репозитории рядом
npm run dev            # auth :4001, core :4002, gateway :3000
# в другом окне:
cd ../studybuddy-frontend && npm install && npm run dev      # http://localhost:5173
```

Через Docker: `docker compose up --build` (в этом репозитории) → http://localhost:3000.

Демо-вход: `alina@edu.hse.ru` / `studybuddy1`, администратор: `admin@studybuddy.ru` / `admin12345`.

Онлайн-версия: Render, образ «всё в одном» из `develop` — см. [docs/HOSTING.md](docs/HOSTING.md).

## Проверки

- В каждом репозитории: `npm run lint` и `npm test` (во frontend — `npm test` и `npm run build`).
- Здесь: `npm test` — сквозные тесты: auth, core и gateway поднимаются вместе и проходят сценарии вход → поиск → запись → чат → отзыв → модерация.

## Как мы работаем с Git

В каждом репозитории действует Git Flow из методички ЛР7: `main` (прод), `develop` (интеграция и тестовый сервер), `feature/*`, `release/*`, `hotfix/*`. Личные ветки разработчиков `sandbox/<роль>-<номер>` (`backend-1`, `backend-2`, `frontend-1`, `frontend-2`, в главном репозитории `devops-1`) — это долгоживущие feature-ветки: PR идёт в `develop`. Регламент: [docs/GIT_FLOW.md](docs/GIT_FLOW.md). Новая песочница: `npm run new-sandbox -- auth-service 3`.

CI/CD: каждый репозиторий на PR в `develop`/`main` запускает линтер, тесты (Node 20 и 22) и сборку Docker-образа; при слиянии в `develop` публикует образ `ghcr.io/fedikss/<репозиторий>:staging`, при слиянии релиза в `main` — `:latest`. Выкладку на тестовый сервер и на прод выполняет workflow «Выкладка на сервер» (`deploy.yml`, включается переменной `DEPLOY_ENABLED=true`).

## Версии

См. [CHANGELOG.md](CHANGELOG.md). Версионирование — SemVer. Jira: проект SAM1.
