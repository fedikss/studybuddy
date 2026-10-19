# Настройка защиты веток на GitHub

Настройки: **Settings → Branches → Add branch ruleset** (или Branch protection rule). Для приватных репозиториев на бесплатном тарифе защита веток может быть недоступна — тогда репозиторий делается публичным либо правила соблюдаются по регламенту.

## Ветка `main`

- [x] Require a pull request before merging
  - Required approvals: **2**
  - Dismiss stale pull request approvals when new commits are pushed
  - Require review from Code Owners
  - Require conversation resolution before merging
- [x] Require status checks to pass before merging
  - Обязательные проверки: `Проверки (Node 20)`, `Проверки (Node 22)`, `Сборка`
  - Require branches to be up to date before merging
- [x] Require linear history — **выключено** (нужны merge-коммиты по Git Flow)
- [x] Do not allow bypassing the above settings
- [x] Restrict force pushes (запрещены), Restrict deletions (запрещено удаление)

## Ветка `develop`

- [x] Require a pull request before merging — approvals: **1**
- [x] Require status checks to pass: `Проверки (Node 20)`, `Проверки (Node 22)`, `Сборка`
- [x] Require conversation resolution before merging
- [x] Block force pushes, Block deletions

## Ветки `release/*` и `hotfix/*`

- PR в `main` по тем же правилам, что и `develop`; hotfix — 1 одобрение.

## Прочее

- **Settings → General → Pull Requests**: разрешить Merge commits, отключить Squash и Rebase merging; включить «Automatically delete head branches».
- **Settings → Environments → staging**: секреты `STAGING_HOST`, `STAGING_USER`, `STAGING_SSH_KEY`; при необходимости — обязательное утверждение деплоя.
- **Settings → Actions → General**: «Allow GitHub Actions to create and approve pull requests» — выключено; права токена по умолчанию — только чтение.
