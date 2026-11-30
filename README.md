# StudyBuddy

Веб-приложение и серверная часть платформы взаимного обучения студентов (MVP). Репозиторий учебный: на нём отрабатываются Git Flow, проверка кода и CI/CD (лабораторная работа №7).

## Что внутри

| Модуль | Назначение | Задача в Jira |
|---|---|---|
| `src/profile.js` | валидация профиля пользователя | SAM1-17 (US-07) |
| `src/matching.js` | подбор партнёров по предмету, уровню, времени | SAM1-18 (US-08) |
| `src/meetings.js` | запись и отмена занятий | SAM1-19 (US-09) |
| `src/server.js` | HTTP-сервер: маршруты `/health`, `/api/profiles`, `/api/match`, раздача фронтенда | SAM1-22 (US-12) |
| `src/api.js`, `src/auth.js`, `src/store.js` | REST API приложения: вход, профиль, поиск, календарь, занятия, чат, отзывы, админка | — |
| `web/` | фронтенд (React + Vite) по макетам Figma из ЛР5 | — |
| `.github/workflows` | CI/CD: проверки, сборка, деплой на тестовый сервер, релиз | SAM1-20 (US-10) |

## Быстрый старт

Требуется Node.js 20 или новее. У сервера нет внешних зависимостей, зависимости есть только у фронтенда (`web/`).

```bash
npm run lint     # проверка кода сервера
npm test         # тесты сервера
npm run build    # сборка сервера в папку dist/
npm start        # сервер на порту 3000 (PORT); отдаёт web/dist, если он собран
```

### Запуск приложения целиком

```bash
cd web
npm install
npm run build    # собрать фронтенд в web/dist
cd ..
npm start        # открыть http://localhost:3000
```

Режим разработки фронтенда (горячая перезагрузка, запросы `/api` идут на порт 3000):

```bash
npm start                  # в одном терминале
cd web && npm run dev      # во втором, http://localhost:5173
```

Демо-аккаунты (пароль `studybuddy1`): `alina@edu.hse.ru`, `m.orlov@msu.ru`, `e.leb@mipt.ru`. Администратор: `admin@studybuddy.ru` / `admin12345`.

Переменные окружения: `PORT`, `AUTH_SECRET` (секрет подписи токенов, обязательно задать в проде), `DATA_FILE` (путь к JSON-файлу для сохранения данных), `STATIC_DIR` (папка с фронтендом).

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

## Версии

См. [CHANGELOG.md](CHANGELOG.md). Версионирование — SemVer (`MAJOR.MINOR.PATCH`).
