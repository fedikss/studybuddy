// Локальный запуск всех серверных проектов: auth (4001), core (4002), gateway (3000).
// Данные auth и core сохраняются в базах SQLite в ../.studybuddy-data (удалите папку, чтобы сбросить демо-данные).
// Репозитории должны лежать рядом (npm run setup). Фронтенд: в studybuddy-frontend `npm run dev` (порт 5173, /api → gateway).
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';

const dataDir = resolve('..', '.studybuddy-data');
const common = { ...process.env, INTERNAL_KEY: process.env.INTERNAL_KEY || 'dev-internal-key', AUTH_SECRET: process.env.AUTH_SECRET || 'dev-secret-change-me' };
const services = [
  { name: 'auth', repo: 'studybuddy-auth-service', env: { PORT: '4001', DATA_FILE: resolve(dataDir, 'auth.sqlite') } },
  { name: 'core', repo: 'studybuddy-core-service', env: { PORT: '4002', DATA_FILE: resolve(dataDir, 'core.sqlite'), AUTH_URL: 'http://localhost:4001' } },
  { name: 'gateway', repo: 'studybuddy-gateway', env: { PORT: '3000', AUTH_URL: 'http://localhost:4001', CORE_URL: 'http://localhost:4002' } },
];
const watch = !process.argv.includes('--no-reload');

for (const { repo } of services) {
  if (!existsSync(resolve('..', repo, 'src', 'index.js'))) {
    process.stderr.write(`Не найден ../${repo}. Выполните: npm run setup\n`);
    process.exit(1);
  }
}

const children = services.map(({ name, repo, env }) => {
  const dir = resolve('..', repo);
  const child = spawn(process.execPath, [...(watch ? ['--watch'] : []), 'src/index.js'], { cwd: dir, env: { ...common, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  const tag = (data) => data.toString().split('\n').filter(Boolean).forEach((l) => process.stdout.write(`[${name}] ${l}\n`));
  child.stdout.on('data', tag);
  child.stderr.on('data', tag);
  child.on('exit', (code) => {
    process.stdout.write(`[${name}] завершился с кодом ${code}\n`);
    stop();
  });
  return child;
});

function stop() {
  children.forEach((c) => c.kill());
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
