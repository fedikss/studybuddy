'use strict';

const http = require('node:http');
const { validateProfile } = require('./profile');
const { rank } = require('./matching');
const pkg = require('../package.json');
const PROFILES = require('./data/profiles.json');

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function send(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function createServer(profiles = PROFILES) {
  return http.createServer(async (req, res) => {
    try {
      if (req.method === 'GET' && req.url === '/health') {
        return send(res, 200, { status: 'ok', version: pkg.version });
      }
      if (req.method === 'GET' && req.url === '/api/profiles') {
        return send(res, 200, profiles);
      }
      if (req.method === 'POST' && req.url === '/api/profiles/validate') {
        const body = JSON.parse(await readBody(req));
        const errors = validateProfile(body);
        return send(res, 200, { valid: errors.length === 0, errors });
      }
      if (req.method === 'POST' && req.url === '/api/match') {
        const body = JSON.parse(await readBody(req));
        const seeker = profiles.find((p) => p.id === body.seekerId);
        if (!seeker) return send(res, 404, { error: 'Профиль не найден' });
        return send(res, 200, { matches: rank(seeker, profiles) });
      }
      return send(res, 404, { error: 'Не найдено' });
    } catch (err) {
      if (err instanceof SyntaxError) return send(res, 400, { error: 'Некорректный JSON' });
      return send(res, 500, { error: 'Внутренняя ошибка' });
    }
  });
}

module.exports = { createServer };
