// Локальный запуск всей системы одной командой: auth (4001), core (4002), gateway (3000).
// Фронтенд: `cd frontend && npm run dev` (порт 5173, /api проксируется на шлюз)
// либо `npm run build` во frontend — тогда его раздаёт сам шлюз на http://localhost:3000.
import { spawn } from 'node:child_process';

const common = { ...process.env, INTERNAL_KEY: process.env.INTERNAL_KEY || 'dev-internal-key', AUTH_SECRET: process.env.AUTH_SECRET || 'dev-secret-change-me' };
const services = [
  { name: 'auth', dir: 'auth-service', env: { PORT: '4001' } },
  { name: 'core', dir: 'core-service', env: { PORT: '4002', AUTH_URL: 'http://localhost:4001' } },
  { name: 'gateway', dir: 'gateway', env: { PORT: '3000', AUTH_URL: 'http://localhost:4001', CORE_URL: 'http://localhost:4002' } },
];
const watch = !process.argv.includes('--no-reload');

const children = services.map(({ name, dir, env }) => {
  const args = [...(watch ? ['--watch'] : []), `${dir}/src/index.js`];
  const child = spawn(process.execPath, args, { env: { ...common, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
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
