// Запуск всех серверных сервисов в одном контейнере (образ deploy/Dockerfile).
// Если любой сервис упал — завершаемся с ошибкой, и хостинг перезапустит контейнер.
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const dataDir = process.env.DATA_DIR || '/data';
const base = { ...process.env, AUTH_URL: 'http://127.0.0.1:4001', CORE_URL: 'http://127.0.0.1:4002' };
const services = [
  { name: 'auth', dir: 'auth', env: { PORT: '4001', DATA_FILE: join(dataDir, 'auth.sqlite') } },
  { name: 'core', dir: 'core', env: { PORT: '4002', DATA_FILE: join(dataDir, 'core.sqlite') } },
  { name: 'gateway', dir: 'gateway', env: { PORT: process.env.PORT || '10000' } },
];

const children = services.map(({ name, dir, env }) => {
  const child = spawn(process.execPath, ['src/index.js'], { cwd: join(import.meta.dirname, dir), env: { ...base, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  const out = (data) => data.toString().split('\n').filter(Boolean).forEach((line) => process.stdout.write(`[${name}] ${line}\n`));
  child.stdout.on('data', out);
  child.stderr.on('data', out);
  child.on('exit', (code) => {
    process.stdout.write(`[${name}] остановлен (код ${code}) — перезапуск контейнера\n`);
    children.forEach((c) => c.kill());
    process.exit(1);
  });
  return child;
});

const stop = () => {
  children.forEach((c) => c.kill('SIGTERM'));
  setTimeout(() => process.exit(0), 500);
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
