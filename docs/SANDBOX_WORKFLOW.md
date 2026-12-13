# Работа в sandbox-ветках (с версии 2.0)

Каждый сервис — **отдельный репозиторий**, а в каждом репозитории: прод-ветка **`main`** и личные ветки разработчиков **`sandbox/<роль>-<номер>`**. Работаем только в своей песочнице, готовое вливаем в `main` через Pull Request.

| Репозиторий | Песочницы | Кто |
|---|---|---|
| `studybuddy-auth-service` | `sandbox/backend-1`, `sandbox/backend-2` | бэкендеры 1 и 2 |
| `studybuddy-core-service` | `sandbox/backend-1`, `sandbox/backend-2` | бэкендеры 1 и 2 |
| `studybuddy-gateway` | `sandbox/backend-1`, `sandbox/backend-2` | бэкендеры 1 и 2 |
| `studybuddy-frontend` | `sandbox/frontend-1`, `sandbox/frontend-2` | фронтендеры 1 и 2 |
| `studybuddy` (главный) | `sandbox/devops-1` | DevOps / QA |

Один человек может работать в нескольких репозиториях: у него в каждом своя ветка с одним и тем же именем (`sandbox/backend-1` в auth и в core — это разные ветки разных репозиториев).

```
studybuddy-auth-service:  sandbox/backend-1 ─┐
                          sandbox/backend-2 ─┴─► Pull Request ─► main ─► CI/CD ─► образ в GHCR
(так же в core-service, gateway, frontend и studybuddy)
```

Новая песочница создаётся одной командой (из папки `studybuddy`):

```bash
npm run new-sandbox -- auth-service 3     # → sandbox/backend-3 в studybuddy-auth-service
npm run new-sandbox -- frontend 3         # → sandbox/frontend-3 в studybuddy-frontend
```

## Ежедневная работа

```bash
cd studybuddy-auth-service
git switch sandbox/backend-1
git fetch origin && git merge origin/main     # подтянуть свежий main
# ... работа, небольшие коммиты (Conventional Commits, ключ Jira в конце) ...
npm run lint && npm test
git push
```

## Слияние в прод

1. Откройте Pull Request **`sandbox/<роль>-<номер>` → `main`** (шаблон описания подставится сам).
2. Запустятся проверки: линтер и тесты (Node 20 и 22), сборка Docker-образа и «Политика веток».
3. Ревью: другой участник оставляет замечания или нажимает Approve.
4. После зелёных проверок и одобрения — **Merge pull request** (merge commit, ветка **не удаляется**: песочница живёт дальше).
5. После слияния «CD (прод)» публикует образ `ghcr.io/fedikss/<репозиторий>:latest` и `:<sha>`.
6. Остальные подтягивают свежий `main` в свои песочницы (`git merge origin/main`).
7. Выкладка на сервер: в репозитории `studybuddy` запускается workflow «Выкладка на сервер» (`deploy.yml`).

## Контракты между сервисами

Сервисы общаются по HTTP (см. [ARCHITECTURE.md](ARCHITECTURE.md), раздел «Внутренние контракты»). Изменение контракта (маршрут, формат тела, заголовки) выкатывается совместимо: сначала сервис-получатель, затем отправитель. После изменения запустите сквозные тесты в `studybuddy` (`npm test`) — они берут код соседних репозиториев. Общий код (`shared/`) скопирован в каждый сервис: правка вносится во все копии отдельными PR.

## Правила

- В `main` вливаются только `sandbox/*` и `hotfix/*` (проверяет workflow «Политика веток»).
- Прямые коммиты и `git push --force` в `main` запрещены; в чужие sandbox-ветки не пушим.
- Конфликт решает автор PR: подтянуть `main` в песочницу, разрешить локально, перезапустить тесты.
- Срочное исправление прода: ветка `hotfix/X.Y.Z` от `main`, PR в `main`, затем `main` подтягивается во все песочницы.
- Версия повышается отдельным коммитом в песочнице перед выпуском (`package.json`, `CHANGELOG.md`), тег `vX.Y.Z` ставится на `main`.

## Настройка защиты `main` (владелец репозитория, в каждом репозитории)

Settings → Branches → правило для `main`: Require a pull request before merging (1 одобрение), Require status checks: «Проверки (Node 20)», «Проверки (Node 22)», «Источник PR — sandbox/* или hotfix/*» (во frontend вместо проверок Node — «Фронтенд (тесты и сборка)»). Запретить force-push и удаление.
