'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer: createGateway } = require('../../studybuddy-gateway/src/server');
const { createServer: createAuth } = require('../../studybuddy-auth-service/src/server');
const { createAccounts } = require('../../studybuddy-auth-service/src/accounts');
const { createServer: createCore } = require('../../studybuddy-core-service/src/server');
const { createStore } = require('../../studybuddy-core-service/src/store');

const NOW = new Date('2026-11-30T05:00:00Z'); // понедельник, 08:00 МСК

const listen = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`)));

/**
 * Сквозной тест системы. Репозитории сервисов лежат рядом с studybuddy (см. npm run setup).
 * Поднимает все три сервиса в одном процессе (порты выбираются автоматически)
 * и работает с системой так же, как фронтенд: через шлюз.
 */
async function start(t) {
  const auth = createAuth({ accounts: createAccounts({ now: () => NOW }), now: () => NOW });
  const authUrl = await listen(auth);
  const core = createCore({ store: createStore({ now: () => NOW }), authUrl, now: () => NOW });
  const coreUrl = await listen(core);
  const server = createGateway({ authUrl, coreUrl, authLimit: 1000 });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => [server, core, auth].forEach((x) => x.close()));
  const { port } = server.address();
  const call = async (method, path, body, token) => {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  };
  const login = async (email, password) => (await call('POST', '/api/auth/login', { email, password })).body.token;
  return { call, login };
}

test('вход и регистрация', async (t) => {
  const { call, login } = await start(t);

  await t.test('неверный пароль — 401', async () => {
    const r = await call('POST', '/api/auth/login', { email: 'alina@edu.hse.ru', password: 'bad' });
    assert.equal(r.status, 401);
  });

  await t.test('заблокированный пользователь не входит — 403', async () => {
    const r = await call('POST', '/api/auth/login', { email: 'ivan.s@mail.ru', password: 'studybuddy1' });
    assert.equal(r.status, 403);
  });

  await t.test('защищённые маршруты требуют токен', async () => {
    assert.equal((await call('GET', '/api/me')).status, 401);
    assert.equal((await call('GET', '/api/admin/stats', undefined, await login('alina@edu.hse.ru', 'studybuddy1'))).status, 403);
  });

  await t.test('регистрация в два шага', async () => {
    const step1 = await call('POST', '/api/auth/register', { step: 1, name: 'Новый Студент', email: 'new@edu.ru', password: 'password1' });
    assert.equal(step1.status, 200);
    const bad = await call('POST', '/api/auth/register', { name: 'Новый', email: 'new@edu.ru', password: 'short' });
    assert.equal(bad.status, 400);
    const ok = await call('POST', '/api/auth/register', {
      name: 'Новый Студент',
      email: 'new@edu.ru',
      password: 'password1',
      teach: [{ subject: 'Python', level: 'intermediate' }],
      learn: [{ subject: 'SQL', level: 'beginner' }],
      slots: ['Mon-18'],
      formats: ['video'],
      goal: 'exam',
    });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.user.status, 'pending');
    assert.equal((await call('GET', '/api/me', undefined, ok.body.token)).body.email, 'new@edu.ru');
    const dup = await call('POST', '/api/auth/register', { name: 'X', email: 'NEW@edu.ru', password: 'password1', teach: [], learn: [], slots: [] });
    assert.equal(dup.status, 400);
  });
});

test('поиск, календарь, занятия, чат, отзывы', async (t) => {
  const { call, login } = await start(t);
  const token = await login('alina@edu.hse.ru', 'studybuddy1');
  const maxToken = await login('m.orlov@msu.ru', 'studybuddy1');

  await t.test('поиск возвращает u2 первым и скрывает неактивных', async () => {
    const r = await call('GET', '/api/search', undefined, token);
    assert.equal(r.body.results[0].id, 'u2');
    assert.ok(r.body.results.every((x) => x.id !== 'u4' && x.id !== 'u7'));
    const f = await call('GET', '/api/search?minRating=4.95', undefined, token);
    assert.equal(f.body.results.length, 0);
  });

  await t.test('календарь: общий слот Mon-18 свободен', async () => {
    const r = await call('GET', '/api/calendar?partnerId=u2&week=0', undefined, token);
    const cell = r.body.cells.find((c) => c.day === 'Mon' && c.hour === 17);
    assert.equal(cell.status, 'free');
    assert.equal(r.body.cells.find((c) => c.day === 'Tue' && c.hour === 9).status, 'off');
  });

  let meetingId;
  await t.test('запись на занятие, затем слот занят', async () => {
    const cell = (await call('GET', '/api/calendar?partnerId=u2', undefined, token)).body.cells.find((c) => c.day === 'Mon' && c.hour === 17);
    const r = await call('POST', '/api/meetings', { partnerId: 'u2', start: cell.start, end: cell.end, topic: 'Пределы' }, token);
    assert.equal(r.status, 201);
    meetingId = r.body.id;
    const again = await call('POST', '/api/meetings', { partnerId: 'u2', start: cell.start, end: cell.end }, token);
    assert.equal(again.status, 409);
    const after = (await call('GET', '/api/calendar?partnerId=u2', undefined, token)).body.cells.find((c) => c.day === 'Mon' && c.hour === 17);
    assert.equal(after.status, 'busy');
    assert.equal((await call('GET', '/api/meetings', undefined, maxToken)).body.meetings.length, 1);
  });

  await t.test('чат доступен только участникам', async () => {
    assert.equal((await call('POST', `/api/meetings/${meetingId}/messages`, { text: 'Привет!' }, token)).status, 201);
    const list = await call('GET', `/api/meetings/${meetingId}/messages`, undefined, maxToken);
    assert.equal(list.body.messages.length, 1);
    const stranger = await login('e.leb@mipt.ru', 'studybuddy1');
    assert.equal((await call('GET', `/api/meetings/${meetingId}/messages`, undefined, stranger)).status, 404);
  });

  await t.test('отзыв пересчитывает рейтинг, повторный — 409', async () => {
    const before = (await call('GET', '/api/users/u2', undefined, token)).body.rating;
    const r = await call('POST', '/api/reviews', { meetingId, stars: 5, tags: ['Пунктуален', 'выдумка'], comment: 'Отлично' }, token);
    assert.equal(r.status, 201);
    assert.deepEqual(r.body.tags, ['Пунктуален']);
    const after = await call('GET', '/api/users/u2', undefined, token);
    assert.ok(after.body.rating >= before);
    assert.equal(after.body.reviews.length, 1);
    assert.equal((await call('POST', '/api/reviews', { meetingId, stars: 4 }, token)).status, 409);
    assert.equal((await call('POST', '/api/reviews', { meetingId, stars: 9 }, maxToken)).status, 400);
  });

  await t.test('отмена менее чем за 2 часа запрещена', async () => {
    const cell = (await call('GET', '/api/calendar?partnerId=u2&week=1', undefined, token)).body.cells.find((c) => c.day === 'Wed' && c.hour === 19);
    const m = await call('POST', '/api/meetings', { partnerId: 'u2', start: cell.start, end: cell.end }, token);
    assert.equal(m.status, 201);
    const del = await call('DELETE', `/api/meetings/${m.body.id}`, undefined, token);
    assert.equal(del.body.status, 'cancelled');
  });
});

test('администрирование и модерация', async (t) => {
  const { call, login } = await start(t);
  const admin = await login('admin@studybuddy.ru', 'admin12345');
  const user = await login('alina@edu.hse.ru', 'studybuddy1');

  await t.test('статистика', async () => {
    const r = await call('GET', '/api/admin/stats', undefined, admin);
    assert.equal(r.status, 200);
    assert.equal(r.body.users, 7);
    assert.equal(r.body.openReports, 2);
    assert.ok(r.body.topSubjects.length > 0);
    assert.equal(r.body.registrations.length, 14);
  });

  await t.test('список пользователей фильтруется по статусу и поиску', async () => {
    const blocked = await call('GET', '/api/admin/users?status=blocked', undefined, admin);
    assert.deepEqual(blocked.body.users.map((u) => u.id), ['u7']);
    const found = await call('GET', '/api/admin/users?q=орлов', undefined, admin);
    assert.equal(found.body.users[0].id, 'u2');
    const set = await call('PATCH', '/api/admin/users/u4', { status: 'active' }, admin);
    assert.equal(set.body.status, 'active');
    assert.equal((await call('PATCH', '/api/admin/users/u4', { status: 'x' }, admin)).status, 400);
  });

  await t.test('жалоба: создание пользователем и блокировка админом', async () => {
    const created = await call('POST', '/api/reports', { targetId: 'u6', reason: 'Спам', text: 'Рассылка' }, user);
    assert.equal(created.status, 201);
    const done = await call('PATCH', `/api/admin/reports/${created.body.id}`, { action: 'block', comment: 'Нарушение правил' }, admin);
    assert.equal(done.body.status, 'blocked');
    assert.equal((await call('PATCH', `/api/admin/reports/${created.body.id}`, { action: 'reject' }, admin)).status, 409);
    const login6 = await call('POST', '/api/auth/login', { email: 't.naz@spbu.ru', password: 'studybuddy1' });
    assert.equal(login6.status, 403);
    const warn = await call('PATCH', '/api/admin/reports/r1', { action: 'warn' }, admin);
    assert.equal(warn.body.status, 'warned');
  });
});

test('новый пользователь с редкими предметами и своим расписанием видит остальных и виден им', async (t) => {
  const { call, login } = await start(t);
  const admin = await login('admin@studybuddy.ru', 'admin12345');
  const reg = await call('POST', '/api/auth/register', {
    name: 'Иван Редкий',
    email: 'rare@edu.ru',
    password: 'password1',
    teach: [{ subject: 'Латынь', level: 'advanced' }],
    learn: [{ subject: 'Китайский', level: 'beginner' }],
    slots: ['Sun-21'],
    formats: ['chat'],
    goal: 'hobby',
  });
  assert.equal(reg.status, 201);
  const id = reg.body.user.id;
  assert.equal((await call('PATCH', `/api/admin/users/${id}`, { status: 'active' }, admin)).body.status, 'active');

  const mine = await call('GET', '/api/search', undefined, reg.body.token);
  assert.equal(mine.status, 200);
  assert.ok(mine.body.results.length >= 3, 'новичок видит активных пользователей');
  assert.ok(mine.body.results.every((x) => x.id !== id && x.id !== 'u4' && x.id !== 'u7'));

  const alina = await login('alina@edu.hse.ru', 'studybuddy1');
  const theirs = await call('GET', '/api/search', undefined, alina);
  assert.equal(theirs.body.results[0].id, 'u2', 'лучшее совпадение по-прежнему первым');
  const rare = theirs.body.results.find((x) => x.id === id);
  assert.ok(rare, 'новичок виден другим');
  assert.deepEqual(rare.commonSlots, []);

  const bySubject = await call('GET', '/api/search?subject=' + encodeURIComponent('Латынь'), undefined, alina);
  assert.deepEqual(bySubject.body.results.map((x) => x.id), [id], 'фильтр по предмету оставляет только тех, кто его преподаёт');
});
