'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { validateProfile } = require('./profile');
const { rank } = require('./matching');
const { createStore } = require('./store');
const { createApi } = require('./api');
const pkg = require('../package.json');
const PROFILES = require('./data/profiles.json');

const MAX_BODY = 1024 * 1024;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > MAX_BODY) {
        reject(new Error('too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function send(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

/** Отдаёт собранный фронтенд (web/dist); для неизвестных путей — index.html (SPA). */
function serveStatic(staticDir, pathname, res) {
  const root = path.resolve(staticDir);
  let file = path.join(root, decodeURIComponent(pathname));
  if (!file.startsWith(root)) return false;
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
  if (!fs.existsSync(file)) return false;
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
  return true;
}

/**
 * @param {object[]} profiles стартовые профили (для тестов можно передать свои)
 * @param {{store?: object, staticDir?: string, dataFile?: string, now?: () => Date}} options
 */
function createServer(profiles = PROFILES, options = {}) {
  const store = options.store || createStore({ profiles, file: options.dataFile || null, now: options.now });
  const api = createApi(store, { now: options.now });

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const { pathname } = url;
      const query = Object.fromEntries(url.searchParams);
      const readJson = async () => {
        const raw = await readBody(req);
        return raw ? JSON.parse(raw) : {};
      };

      if (req.method === 'GET' && pathname === '/health') {
        return send(res, 200, { status: 'ok', version: pkg.version });
      }
      if (req.method === 'GET' && pathname === '/api/profiles') {
        return send(res, 200, store.users.filter((u) => u.role === 'user').map(({ passHash, ...rest }) => rest));
      }
      if (req.method === 'POST' && pathname === '/api/profiles/validate') {
        const errors = validateProfile(await readJson());
        return send(res, 200, { valid: errors.length === 0, errors });
      }
      if (req.method === 'POST' && pathname === '/api/match') {
        const body = await readJson();
        const active = store.users.filter((u) => u.role === 'user' && u.status === 'active');
        const seeker = active.find((p) => p.id === body.seekerId);
        if (!seeker) return send(res, 404, { error: 'Профиль не найден' });
        return send(res, 200, { matches: rank(seeker, active) });
      }

      const handled = await api(req, pathname, query, readJson);
      if (handled) return send(res, handled.status, handled.payload);

      if (req.method === 'GET' && !pathname.startsWith('/api/') && options.staticDir && serveStatic(options.staticDir, pathname, res)) {
        return undefined;
      }
      return send(res, 404, { error: 'Не найдено' });
    } catch (err) {
      if (err instanceof SyntaxError) return send(res, 400, { error: 'Некорректный JSON' });
      return send(res, 500, { error: 'Внутренняя ошибка' });
    }
  });
}

module.exports = { createServer };
