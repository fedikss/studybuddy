import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function copyDir(from, to) {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    if (name === 'node_modules' || name === 'test') continue;
    const source = join(from, name);
    const target = join(to, name);
    if (statSync(source).isDirectory()) copyDir(source, target);
    else copyFileSync(source, target);
  }
}

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
rmSync('dist', { recursive: true, force: true });
['auth-service', 'core-service', 'gateway', 'shared'].forEach((d) => copyDir(d, `dist/${d}`));
copyFileSync('package.json', 'dist/package.json');
writeFileSync(
  'dist/version.json',
  JSON.stringify({ version: pkg.version, commit: process.env.GITHUB_SHA || 'local', builtAt: new Date().toISOString() }, null, 2) + '\n',
);
process.stdout.write(`Сборка бэкенда ${pkg.version} готова: dist/\n`);
