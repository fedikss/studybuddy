'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../src/server');

function request(server, method, path, body) {
  const { port } = server.address();
  return fetch(`http://127.0.0.1:${port}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
}

test('API', async (t) => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());

  await t.test('GET /health возвращает ok и версию', async () => {
    const res = await request(server, 'GET', '/health');
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.status, 'ok');
    assert.match(body.version, /^\d+\.\d+\.\d+$/);
  });

  await t.test('POST /api/match подбирает партнёров для u1', async () => {
    const res = await request(server, 'POST', '/api/match', { seekerId: 'u1' });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.matches[0].candidateId, 'u2');
  });

  await t.test('POST /api/match для неизвестного пользователя — 404', async () => {
    const res = await request(server, 'POST', '/api/match', { seekerId: 'nope' });
    assert.equal(res.status, 404);
  });

  await t.test('POST /api/profiles/validate находит ошибки', async () => {
    const res = await request(server, 'POST', '/api/profiles/validate', { name: '' });
    const body = await res.json();
    assert.equal(body.valid, false);
    assert.ok(body.errors.length > 0);
  });

  await t.test('неизвестный маршрут — 404', async () => {
    const res = await request(server, 'GET', '/nope');
    assert.equal(res.status, 404);
  });
});

test('некорректный JSON в запросе — 400, а не 500', async (t) => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const res = await request(server, 'POST', '/api/match', '{oops');
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'Некорректный JSON');
});
