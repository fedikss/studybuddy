// Создаёт личную sandbox-ветку разработчика от актуального main и публикует её.
//   npm run new-sandbox -- <backend|frontend|devops> <номер|имя>     например: npm run new-sandbox -- frontend 3
//   добавьте --local, чтобы не пушить ветку
import { spawnSync } from 'node:child_process';

const ROLES = ['backend', 'frontend', 'devops'];
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const local = process.argv.includes('--local');
const [role, id] = args;

const fail = (msg) => {
  process.stderr.write(`${msg}\n`);
  process.exit(1);
};

if (!ROLES.includes(role) || !id || !/^[a-z0-9][a-z0-9-]*$/.test(id)) {
  fail(`Использование: npm run new-sandbox -- <${ROLES.join('|')}> <номер|имя-латиницей>`);
}

const git = (...a) => {
  const r = spawnSync('git', a, { encoding: 'utf8' });
  if (r.status !== 0) fail(`git ${a.join(' ')}\n${r.stderr || r.stdout}`);
  return r.stdout.trim();
};

if (git('status', '--porcelain')) fail('Есть незакоммиченные изменения: сохраните их или сделайте stash.');
const name = `sandbox/${role}-${id}`;
git('fetch', 'origin', 'main');
if (spawnSync('git', ['rev-parse', '--verify', '-q', name]).status === 0) fail(`Ветка ${name} уже существует.`);
git('switch', '-c', name, 'origin/main');
if (!local) git('push', '-u', 'origin', name);
process.stdout.write(`Готово: вы на ветке ${name} (создана от origin/main)${local ? '' : ' и опубликована'}.\n`);
