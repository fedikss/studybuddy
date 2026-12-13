// Запускает тесты всех серверных проектов (auth-service, core-service, gateway: <проект>/test/*.test.js) через node --test.
// Без шаблонов в аргументах — одинаково работает в Node 20/22 и в Windows.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const files = [];
const projects = ['auth-service', 'core-service', 'gateway', 'shared'].filter((d) => existsSync(d));
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules') continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (path.replaceAll('\\', '/').includes('/test/') && name.endsWith('.test.js')) files.push(path);
  }
}
projects.forEach(walk);

if (files.length === 0) {
  process.stderr.write('Тесты не найдены\n');
  process.exit(1);
}
const run = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
process.exit(run.status ?? 1);
