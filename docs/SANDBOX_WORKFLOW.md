# Работа в sandbox-ветках (с версии 2.0)

Сервисы — это **проекты в репозитории** (`frontend/`, `auth-service/`, `core-service/`, `gateway/`), а не ветки. У каждого участника команды **одна долгоживущая ветка-песочница** `sandbox/<роль>-<номер>`, в ней он и работает в «своих» проектах. Готовое вливается в **`main`** — это прод: из `main` собираются и публикуются образы (workflow «CD (прод)»).

```
sandbox/backend-1  ─┐
sandbox/backend-2  ─┤
sandbox/frontend-1 ─┼─► Pull Request ─► main (прод) ─► CI/CD ─► 4 образа в GHCR
sandbox/frontend-2 ─┤
sandbox/devops-1   ─┘
```

## Проекты и ветки команды

| Ветка | Проекты (зона ответственности) |
|---|---|
| `sandbox/backend-1` | `auth-service/`, `gateway/`, `shared/` |
| `sandbox/backend-2` | `core-service/` |
| `sandbox/frontend-1` | `frontend/` — вход, регистрация, профиль, поиск |
| `sandbox/frontend-2` | `frontend/` — календарь, занятия, комната, отзыв, админ-панель (`pages/admin`) |
| `sandbox/devops-1` | `.github/`, `scripts/`, `docs/`, `docker-compose*.yml`, интеграционные тесты |

Зона ответственности задаёт ревьюеров (CODEOWNERS), но не запрещает править другие проекты: изменение в чужом проекте согласуйте с его владельцем в PR.

Новая песочница создаётся одной командой:

```bash
npm run new-sandbox -- backend 3      # → sandbox/backend-3 от актуального main
npm run new-sandbox -- frontend 3     # → sandbox/frontend-3
```

## Ежедневная работа

```bash
git switch sandbox/frontend-1
git fetch origin && git merge origin/main     # подтянуть свежий main
# ... работа, небольшие коммиты (Conventional Commits, ключ Jira в конце) ...
npm run lint && npm test                      # серверные тесты
cd frontend && npm test && npm run build      # фронтенд
git push
```

## Слияние в прод

1. Откройте Pull Request **`sandbox/<роль>-<номер>` → `main`** (шаблон описания подставится сам).
2. Запустятся проверки: линтер и тесты (Node 20 и 22), фронтенд, сборка, Docker-образы и «Политика веток».
3. Ревью: другой участник (по CODEOWNERS) оставляет замечания или нажимает Approve.
4. После зелёных проверок и одобрения — **Merge pull request** (merge commit, ветка **не удаляется**: песочница живёт дальше).
5. После слияния запускается «CD (прод)»: тесты → сборка и публикация четырёх образов → выкладка на сервер (если включена).
6. Остальные участники подтягивают свежий `main` в свои песочницы (`git merge origin/main`).

## Правила

- В `main` вливаются только `sandbox/*` и `hotfix/*` (проверяет workflow «Политика веток»).
- Прямые коммиты и `git push --force` в `main` запрещены; в чужие sandbox-ветки не пушим.
- Конфликт решает автор PR: подтянуть `main` в песочницу, разрешить локально, перезапустить тесты.
- Срочное исправление прода: ветка `hotfix/X.Y.Z` от `main`, PR в `main`, затем `main` подтягивается во все песочницы.
- Версия (`package.json`, `CHANGELOG.md`) повышается отдельным коммитом в песочнице devops перед выпуском, тег `vX.Y.Z` ставится на `main`.

## Настройка защиты `main` (владелец репозитория)

Settings → Branches → правило для `main`: Require a pull request before merging (1 одобрение), Require status checks: «Проверки (Node 20)», «Проверки (Node 22)», «Сборка», «Фронтенд (тесты и сборка)», «Источник PR — sandbox/* или hotfix/*». Запретить force-push и удаление.
