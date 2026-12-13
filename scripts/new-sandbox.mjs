// Создаёт личную sandbox-ветку разработчика в одном из репозиториев проекта (от актуального develop) и публикует её.
//   npm run new-sandbox -- <репозиторий> <номер|имя>
//   например: npm run new-sandbox -- auth-service 3   → ветка sandbox/backend-3 в studybuddy-auth-service
//             npm run new-sandbox -- frontend 3       → sandbox/frontend-3 в studybuddy-frontend
//   репозитории: auth-service | core-service | gateway | frontend | studybuddy;  --local — без публикации
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROLES } from './repos.mjs';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const local = process.argv.includes('--local');
const [short, id] = args;

const fail = (msg) => {
  process.stderr.write(`${msg}\n`);
  process.exit(1);
};

const repo = short === 'studybuddy' ? 'studybuddy' : `studybuddy-${short}`;
if (!ROLES[repo] || !id || !/^[a-z0-9][a-z0-9-]*$/.test(id)) {
  fail('Использование: npm run new-sandbox -- <auth-service|core-service|gateway|frontend|studybuddy> <номер|имя-латиницей>');
}
const dir = repo === 'studybuddy' ? process.cwd() : resolve('..', repo);
if (!existsSync(dir)) fail(`Репозиторий не найден: ${dir}. Выполните: npm run setup`);

const git = (...a) => {
  const r = spawnSync('git', ['-C', dir, ...a], { encoding: 'utf8' });
  if (r.status !== 0) fail(`git ${a.join(' ')}\n${r.stderr || r.stdout}`);
  return r.stdout.trim();
};

if (git('status', '--porcelain')) fail('Есть незакоммиченные изменения: сохраните их или сделайте stash.');
const name = `sandbox/${ROLES[repo]}-${id}`;
git('fetch', 'origin', 'develop');
if (spawnSync('git', ['-C', dir, 'rev-parse', '--verify', '-q', name]).status === 0) fail(`Ветка ${name} уже существует.`);
git('switch', '-c', name, 'origin/develop');
if (!local) git('push', '-u', 'origin', name);
process.stdout.write(`Готово: ${repo}, ветка ${name} (от origin/develop)${local ? '' : ', опубликована'}.\n`);
