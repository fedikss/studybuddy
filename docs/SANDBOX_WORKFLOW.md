# Работа в sandbox-ветках (с версии 2.0)

У каждого участника команды есть **своя долгоживущая ветка-песочница** `sandbox/<роль>-<номер>`. Разработчик работает только в ней. Готовое вливается в **`main`** — это прод: из `main` собираются и публикуются образы (workflow «CD (прод)»).

```
sandbox/backend-1  ─┐
sandbox/backend-2  ─┤
sandbox/frontend-1 ─┼──► Pull Request ──► main (прод) ──► CI/CD ──► образы в GHCR
sandbox/frontend-2 ─┤
sandbox/devops-1   ─┘
```

## Ветки команды

| Ветка | Роль | Зона ответственности |
|---|---|---|
| `sandbox/backend-1` | Backend | `backend/auth-service`, `backend/gateway` (вход, токены, шлюз) |
| `sandbox/backend-2` | Backend | `backend/core-service` (профили, поиск, занятия, чат, отзывы, админка) |
| `sandbox/frontend-1` | Frontend | вход, регистрация, профиль, поиск (`frontend/src/pages`) |
| `sandbox/frontend-2` | Frontend | календарь, занятия, комната, отзыв, админ-экраны |
| `sandbox/devops-1` | DevOps / QA | CI/CD, Docker, `docs/`, `scripts/`, интеграционные тесты |

Новый участник создаёт себе ветку одной командой (роль — `backend`, `frontend` или `devops`):

```bash
npm run new-sandbox -- frontend 3      # → sandbox/frontend-3 от актуального main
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
