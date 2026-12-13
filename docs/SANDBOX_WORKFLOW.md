# Работа в sandbox-ветках (с версии 2.0)

У каждого участника команды есть **своя долгоживущая ветка-песочница в каждом сервисе, где он работает**: `sandbox/<слой>-<сервис>-<номер>`. Разработчик работает только в ней. Готовое вливается в **`main`** — это прод: из `main` собираются и публикуются образы (workflow «CD (прод)»).

```
backend   auth  ── sandbox/backend-auth-1,  sandbox/backend-auth-2  ─┐
backend   core  ── sandbox/backend-core-1,  sandbox/backend-core-2  ─┤
frontend  web   ── sandbox/frontend-web-1,  sandbox/frontend-web-2  ─┼─► Pull Request ─► main (прод) ─► CI/CD ─► образы в GHCR
frontend  admin ── sandbox/frontend-admin-1, sandbox/frontend-admin-2 ┤
devops          ── sandbox/devops-1                                  ─┘
```

## Ветки команды

Два бэкендера (1 и 2) и два фронтендера (1 и 2); у каждого своя песочница в каждом из двух сервисов своего слоя.

| Ветка | Сервис | Каталог |
|---|---|---|
| `sandbox/backend-auth-1`, `sandbox/backend-auth-2` | auth | `backend/auth-service/` (+ `backend/gateway/`, `backend/shared/`) |
| `sandbox/backend-core-1`, `sandbox/backend-core-2` | core | `backend/core-service/` |
| `sandbox/frontend-web-1`, `sandbox/frontend-web-2` | web (экраны пользователя: вход, регистрация, профиль, поиск, календарь, занятия, комната, отзыв) | `frontend/src/` кроме `pages/admin/` |
| `sandbox/frontend-admin-1`, `sandbox/frontend-admin-2` | admin (админ-панель: дашборд, пользователи, модерация) | `frontend/src/pages/admin/` |
| `sandbox/devops-1` | CI/CD, Docker, документы | `.github/`, `scripts/`, `docs/`, `docker-compose*.yml` |

Работа бэкендера или фронтендера в другом сервисе — это новая ветка в нём (чужие песочницы не трогаем).

Новая песочница создаётся одной командой:

```bash
npm run new-sandbox -- backend auth 3      # → sandbox/backend-auth-3 от актуального main
npm run new-sandbox -- frontend admin 3    # → sandbox/frontend-admin-3
npm run new-sandbox -- devops 2            # → sandbox/devops-2
```

## Ежедневная работа

```bash
git switch sandbox/frontend-web-1
git fetch origin && git merge origin/main     # подтянуть свежий main
# ... работа, небольшие коммиты (Conventional Commits, ключ Jira в конце) ...
npm run lint && npm test                      # серверные тесты
cd frontend && npm test && npm run build      # фронтенд
git push
```

## Слияние в прод

1. Откройте Pull Request **`sandbox/<слой>-<сервис>-<номер>` → `main`** (шаблон описания подставится сам).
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
