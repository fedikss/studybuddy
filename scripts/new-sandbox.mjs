// Создаёт личную sandbox-ветку разработчика в одном сервисе от актуального main и публикует её.
//   npm run new-sandbox -- <слой> <сервис> <имя|номер>
//   например: npm run new-sandbox -- backend auth 3   →  sandbox/backend-auth-3
//             npm run new-sandbox -- devops 2         →  sandbox/devops-2
//   добавьте --local, чтобы не пушить ветку
import { spawnSync } from 'node:child_process';

const SERVICES = { backend: ['auth', 'core', 'gateway'], frontend: ['web', 'admin'], devops: [] };
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const local = process.argv.includes('--local');
const [layer, ...rest] = args;
const service = SERVICES[layer] && SERVICES[layer].length ? rest[0] : null;
const id = SERVICES[layer] && SERVICES[layer].length ? rest[1] : rest[0];

const fail = (msg) => {
  process.stderr.write(`${msg}\n`);
  process.exit(1);
};

const usage = Object.entries(SERVICES)
  .map(([l, list]) => (list.length ? `${l} <${list.join('|')}> <номер>` : `${l} <номер>`))
  .join('\n  ');
if (!SERVICES[layer] || (SERVICES[layer].length && !SERVICES[layer].includes(service)) || !id || !/^[a-z0-9][a-z0-9-]*$/.test(id)) {
  fail(`Использование: npm run new-sandbox -- <слой> ...\n  ${usage}`);
}

const git = (...a) => {
  const r = spawnSync('git', a, { encoding: 'utf8' });
  if (r.status !== 0) fail(`git ${a.join(' ')}\n${r.stderr || r.stdout}`);
  return r.stdout.trim();
};

if (git('status', '--porcelain')) fail('Есть незакоммиченные изменения: сохраните их или сделайте stash.');
const name = `sandbox/${[layer, service, id].filter(Boolean).join('-')}`;
git('fetch', 'origin', 'main');
if (spawnSync('git', ['rev-parse', '--verify', '-q', name]).status === 0) fail(`Ветка ${name} уже существует.`);
git('switch', '-c', name, 'origin/main');
if (!local) git('push', '-u', 'origin', name);
process.stdout.write(`Готово: вы на ветке ${name} (создана от origin/main)${local ? '' : ' и опубликована'}.\n`);
