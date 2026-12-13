// Клонирует репозитории сервисов рядом с этим репозиторием (если их ещё нет).
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { OWNER, REPOS } from './repos.mjs';

for (const name of REPOS) {
  const dir = resolve('..', name);
  if (existsSync(dir)) {
    process.stdout.write(`${name}: уже есть (${dir})\n`);
    continue;
  }
  const r = spawnSync('git', ['clone', `https://github.com/${OWNER}/${name}.git`, dir], { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
process.stdout.write('Готово. Запуск: npm run dev (сервисы) и в studybuddy-frontend: npm install && npm run dev\n');
