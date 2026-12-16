'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createServer: createGateway } = require('../../studybuddy-gateway/src/server');
const { createServer: createAuth } = require('../../studybuddy-auth-service/src/server');
const { createAccounts } = require('../../studybuddy-auth-service/src/accounts');
const { createServer: createCore } = require('../../studybuddy-core-service/src/server');
const { createStore } = require('../../studybuddy-core-service/src/store');

const NOW = new Date('2026-11-30T05:00:00Z');
const listen = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`)));

let hasSqlite = true;
try {
  require('node:sqlite');
} catch {
  hasSqlite = false;
}

/** Поднимает систему целиком; с dir — на настоящих базах SQLite (внешние ключи включены). */
async function boot(dir) {
  const files = dir ? { auth: path.join(dir, 'auth.sqlite'), core: path.join(dir, 'core.sqlite') } : {};
  const accounts = createAccounts({ file: files.auth });
  const store = createStore({ file: files.core, now: () => NOW });
  const auth = createAuth({ accounts });
  const authUrl = await listen(auth);
  const core = createCore({ store, authUrl, now: () => NOW });
  const coreUrl = await listen(core);
  const gw = createGateway({ authUrl, coreUrl, authLimit: 1000 });
  const base = await listen(gw);
  const call = async (method, p, body, token) => {
    const res = await fetch(`${base}${p}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  };
  const stop = () => {
    [gw, core, auth].forEach((s) => s.close());
    accounts.close();
    store.close();
  };
  return { call, stop };
}

test('сессии: JWT, refresh с ротацией, выход, смена пароля — через шлюз', async (t) => {
  const { call, stop } = await boot();
  t.after(stop);
  const login = await call('POST', '/api/auth/login', { email: 'alina@edu.hse.ru', password: 'studybuddy1' });
  assert.equal(login.status, 200);
  assert.equal(login.body.token.split('.').length, 3, 'access-токен — JWT');
  assert.ok(login.body.refreshToken);
  assert.equal((await call('GET', '/api/me', undefined, login.body.token)).status, 200);
  assert.equal((await call('GET', '/api/me', undefined, `${login.body.token}x`)).status, 401, 'подпись проверяется');

  const next = await call('POST', '/api/auth/refresh', { refreshToken: login.body.refreshToken });
  assert.equal(next.status, 200);
  assert.equal(next.body.user.email, 'alina@edu.hse.ru');
  assert.equal((await call('POST', '/api/auth/refresh', { refreshToken: login.body.refreshToken })).status, 401, 'refresh одноразовый');

  const fresh = await call('POST', '/api/auth/login', { email: 'alina@edu.hse.ru', password: 'studybuddy1' });
  assert.equal((await call('POST', '/api/auth/password', { current: 'wrong', next: 'new-password-1' }, fresh.body.token)).status, 403);
  assert.equal((await call('POST', '/api/auth/password', { current: 'studybuddy1', next: 'new-password-1' })).status, 401, 'без токена нельзя');
  assert.equal((await call('POST', '/api/auth/password', { current: 'studybuddy1', next: 'new-password-1' }, fresh.body.token)).status, 200);
  assert.equal((await call('POST', '/api/auth/login', { email: 'alina@edu.hse.ru', password: 'studybuddy1' })).status, 401);
  const again = await call('POST', '/api/auth/login', { email: 'alina@edu.hse.ru', password: 'new-password-1' });
  assert.equal(again.status, 200);

  await call('POST', '/api/auth/logout', { refreshToken: again.body.refreshToken });
  assert.equal((await call('POST', '/api/auth/refresh', { refreshToken: again.body.refreshToken })).status, 401);
});

test('SQLite: регистрация, занятие и чат переживают перезапуск всей системы', { skip: hasSqlite ? false : 'нужен Node 22.5+' }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-e2e-'));
  const profile = { name: 'Новичок', email: 'newbie@test.ru', password: 'password-123', teach: [{ subject: 'Go', level: 'advanced' }], learn: [{ subject: 'Python', level: 'beginner' }], slots: ['Mon-17'], formats: ['chat'] };

  let sys = await boot(dir);
  const reg = await sys.call('POST', '/api/auth/register', profile);
  assert.equal(reg.status, 201);
  const cell = (await sys.call('GET', '/api/calendar?partnerId=u2', undefined, reg.body.token)).body.cells.find((c) => c.day === 'Mon' && c.hour === 17);
  const meeting = await sys.call('POST', '/api/meetings', { partnerId: 'u2', start: cell.start, end: cell.end, topic: 'Тест БД' }, reg.body.token);
  assert.equal(meeting.status, 201);
  assert.equal((await sys.call('POST', `/api/meetings/${meeting.body.id}/messages`, { text: 'сохранится в базе' }, reg.body.token)).status, 201);
  sys.stop();

  sys = await boot(dir);
  const login = await sys.call('POST', '/api/auth/login', { email: profile.email, password: profile.password });
  assert.equal(login.status, 200, 'аккаунт и хеш пароля сохранились');
  const list = await sys.call('GET', '/api/meetings', undefined, login.body.token);
  assert.equal(list.body.meetings.length, 1);
  const msgs = await sys.call('GET', `/api/meetings/${meeting.body.id}/messages`, undefined, login.body.token);
  assert.equal(msgs.body.messages[0].text, 'сохранится в базе');
  sys.stop();
});
