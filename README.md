# StudyBuddy API

Серверная часть платформы взаимного обучения студентов (MVP). Репозиторий учебный: на нём отрабатываются Git Flow, проверка кода и CI/CD (лабораторная работа №7).

## Что внутри

| Модуль | Назначение | Задача в Jira |
|---|---|---|
| `src/profile.js` | валидация профиля пользователя | SAM1-17 (US-07) |
| `src/matching.js` | подбор партнёров по предмету, уровню, времени | SAM1-18 (US-08) |
| `src/meetings.js` | запись и отмена занятий | SAM1-19 (US-09) |
| `src/server.js` | HTTP API (`/health`, `/api/profiles`, `/api/match`) | SAM1-22 (US-12) |
| `.github/workflows` | CI/CD: проверки, сборка, деплой на тестовый сервер, релиз | SAM1-20 (US-10) |

## Быстрый старт

Требуется Node.js 20 или новее. Внешних зависимостей нет.

```bash
npm run lint     # проверка кода
npm test         # автоматические тесты
npm run build    # сборка в папку dist/
npm start        # запуск API на порту 3000 (переменная PORT)
```

Проверка работы:

```bash
curl http://localhost:3000/health
curl -X POST http://localhost:3000/api/match -H "Content-Type: application/json" -d '{"seekerId":"u1"}'
```

## Ветки и процессы

- Регламент ветвления: [docs/GIT_FLOW.md](docs/GIT_FLOW.md)
- Конфигурации и релизы: [docs/CONFIG_AND_RELEASES.md](docs/CONFIG_AND_RELEASES.md)
- Защита веток на GitHub: [docs/BRANCH_PROTECTION.md](docs/BRANCH_PROTECTION.md)
- Чек-лист проверки кода: [docs/CODE_REVIEW_CHECKLIST.md](docs/CODE_REVIEW_CHECKLIST.md)
- Журнал проверок кода (ЛР7): [docs/CODE_REVIEW_LOG.md](docs/CODE_REVIEW_LOG.md)

## Управление задачами

Бэклог и доска проекта ведутся в Jira: проект StudyBuddy (ключ SAM1). Номер задачи указывается в названии ветки и в коммитах, например `feature/US-08-search-matching` и `[SAM1-18]`.

## Версии

См. [CHANGELOG.md](CHANGELOG.md). Версионирование — SemVer (`MAJOR.MINOR.PATCH`).
