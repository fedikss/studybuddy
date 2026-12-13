// Сквозные тесты (e2e/*.test.js): поднимают auth, core и gateway из соседних репозиториев в одном процессе.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const files = readdirSync('e2e').filter((n) => n.endsWith('.test.js')).map((n) => join('e2e', n));
const run = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
process.exit(run.status ?? 1);
