'use strict';

const { validateProfile, LEVELS, FORMATS } = require('./profile');
const { rank } = require('./matching');
const { createMeeting, cancelMeeting } = require('./meetings');
const { hashPassword, verifyPassword, signToken, verifyToken } = require('./auth');

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const BLOCKS = [9, 11, 13, 15, 17, 19];
const GOALS = ['exam', 'skill', 'project', 'interview', 'hobby'];
const TAGS = ['Понятно объясняет', 'Пунктуален', 'Хорошо подготовился', 'Дружелюбный', 'Полезные материалы'];
const MSK = 3 * 3600 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => {
  throw new HttpError(status, message);
};

const pad = (n) => String(n).padStart(2, '0');
const norm = (s) => String(s).trim().toLowerCase();

/** Публичное представление пользователя (без хеша пароля и e-mail). */
function publicUser(u) {
  return {
    id: u.id,
    name: u.name,
    rating: Math.round((u.rating || 0) * 10) / 10,
    goal: u.goal || null,
    about: u.about || '',
    teach: u.teach,
    learn: u.learn,
    slots: u.slots,
    formats: u.formats,
    status: u.status,
  };
}

const privateUser = (u) => ({ ...publicUser(u), email: u.email, role: u.role });

/** Дата начала недели (понедельник, 00:00 по Москве) + смещение в неделях. */
function weekStart(now, offset) {
  const local = new Date(now.getTime() + MSK);
  const day = (local.getUTCDay() + 6) % 7;
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - day * 24 * 3600 * 1000 + offset * 7 * 24 * 3600 * 1000);
}

const cellIso = (monday, dayIdx, hour) => {
  const d = new Date(monday.getTime() + dayIdx * 24 * 3600 * 1000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(hour)}:00:00+03:00`;
};

const freeInBlock = (user, day, block) => user.slots.some((s) => s === `${day}-${pad(block)}` || s === `${day}-${pad(block + 1)}`);

function createApi(store, { now = () => new Date() } = {}) {
  const byId = (id) => store.users.find((u) => u.id === id);

  function auth(req) {
    const header = req.headers.authorization || '';
    const payload = verifyToken(header.startsWith('Bearer ') ? header.slice(7) : '');
    const user = payload && byId(payload.sub);
    if (!user || user.status === 'blocked') fail(401, 'Требуется вход');
    return user;
  }
  const adminOnly = (req) => {
    const user = auth(req);
    if (user.role !== 'admin') fail(403, 'Недостаточно прав');
    return user;
  };

  const meetingView = (m, me) => {
    const partner = byId(m.teacherId === me.id ? m.learnerId : m.teacherId);
    return { ...m, partner: partner ? { id: partner.id, name: partner.name } : null, myRole: m.teacherId === me.id ? 'teacher' : 'learner' };
  };

  const recompute = (user) => {
    const mine = store.reviews.filter((r) => r.toId === user.id);
    return mine.length;
  };

  const routes = [];
  const route = (method, pattern, handler) => routes.push({ method, re: new RegExp(`^${pattern}$`), handler });

  // ---------- Авторизация и регистрация ----------
  route('POST', '/api/auth/register', ({ body }) => {
    const errors = [];
    if (typeof body.name !== 'string' || !body.name.trim()) errors.push('Не указано имя');
    if (typeof body.email !== 'string' || !EMAIL_RE.test(body.email)) errors.push('Некорректный e-mail');
    if (typeof body.password !== 'string' || body.password.length < 8) errors.push('Пароль должен быть не короче 8 символов');
    if (body.step !== 1) {
      const profile = { name: body.name, email: body.email, teach: body.teach, learn: body.learn, slots: body.slots || [], formats: body.formats };
      errors.push(...validateProfile(profile).filter((e) => !errors.includes(e) && !e.startsWith('Не указано имя') && !e.startsWith('Некорректный e-mail')));
    }
    if (errors.length) fail(400, errors.join('; '));
    if (store.users.some((u) => norm(u.email) === norm(body.email))) fail(409, 'Пользователь с таким e-mail уже есть');
    if (body.step === 1) return { status: 200, payload: { ok: true } };

    const user = {
      id: store.nextId('u', store.users),
      name: body.name.trim(),
      email: body.email.trim(),
      passHash: hashPassword(body.password),
      role: 'user',
      status: 'pending',
      teach: body.teach,
      learn: body.learn,
      slots: body.slots,
      formats: body.formats && body.formats.length ? body.formats : ['video'],
      goal: GOALS.includes(body.goal) ? body.goal : 'skill',
      about: '',
      rating: 0,
      ratingVotes: 0,
      warnings: 0,
      createdAt: now().toISOString(),
    };
    store.users.push(user);
    store.save();
    return { status: 201, payload: { token: signToken({ sub: user.id }), user: privateUser(user) } };
  });

  route('POST', '/api/auth/login', ({ body }) => {
    const user = store.users.find((u) => norm(u.email) === norm(body.email || ''));
    if (!user || !verifyPassword(body.password || '', user.passHash)) fail(401, 'Неверный e-mail или пароль');
    if (user.status === 'blocked') fail(403, 'Аккаунт заблокирован');
    return { payload: { token: signToken({ sub: user.id }), user: privateUser(user) } };
  });

  // ---------- Профиль ----------
  route('GET', '/api/me', ({ req }) => ({ payload: privateUser(auth(req)) }));

  route('PUT', '/api/me', ({ req, body }) => {
    const me = auth(req);
    const next = {
      name: body.name ?? me.name,
      email: me.email,
      teach: body.teach ?? me.teach,
      learn: body.learn ?? me.learn,
      slots: body.slots ?? me.slots,
      formats: body.formats ?? me.formats,
    };
    const errors = validateProfile(next);
    if (errors.length) fail(400, errors.join('; '));
    Object.assign(me, { name: next.name.trim(), teach: next.teach, learn: next.learn, slots: next.slots, formats: next.formats });
    if (typeof body.about === 'string') me.about = body.about.slice(0, 500);
    if (GOALS.includes(body.goal)) me.goal = body.goal;
    store.save();
    return { payload: privateUser(me) };
  });

  route('GET', '/api/users/(?<id>[\\w-]+)', ({ req, params }) => {
    auth(req);
    const user = byId(params.id);
    if (!user || user.role === 'admin') fail(404, 'Пользователь не найден');
    const reviews = store.reviews
      .filter((r) => r.toId === user.id)
      .map((r) => ({ ...r, fromName: (byId(r.fromId) || {}).name || 'Пользователь' }))
      .reverse();
    return { payload: { ...publicUser(user), reviews, reviewCount: recompute(user) } };
  });

  // ---------- Поиск партнёров ----------
  route('GET', '/api/search', ({ req, query }) => {
    const me = auth(req);
    const subject = (query.subject || '').trim();
    const seeker = subject ? { ...me, learn: [{ subject, level: LEVELS.includes(query.level) ? query.level : 'beginner' }] } : me;
    const pool = store.users.filter((u) => u.role === 'user' && u.status === 'active');
    const minRating = Number(query.minRating) || 0;
    const timeOk = (h) => {
      if (query.time === 'morning') return h < 12;
      if (query.time === 'day') return h >= 12 && h < 18;
      if (query.time === 'evening') return h >= 18;
      return true;
    };
    const results = rank(seeker, pool, 50)
      .map((r) => ({ r, u: byId(r.candidateId) }))
      .filter(({ r, u }) => {
        if (u.rating < minRating) return false;
        if (query.format && !u.formats.includes(query.format)) return false;
        if (query.goal && u.goal !== query.goal) return false;
        if (query.level && !subject && !u.teach.some((t) => t.level === query.level)) return false;
        if (query.time && !r.commonSlots.some((s) => timeOk(Number(s.split('-')[1])))) return false;
        return true;
      })
      .map(({ r, u }) => ({
        ...publicUser(u),
        percent: r.percent,
        commonSlots: r.commonSlots,
        teaches: u.teach.filter((t) => seeker.learn.some((l) => norm(l.subject) === norm(t.subject))),
      }));
    return { payload: { results } };
  });

  // ---------- Календарь и занятия ----------
  route('GET', '/api/calendar', ({ req, query }) => {
    const me = auth(req);
    const partner = byId(query.partnerId);
    if (!partner || partner.role !== 'user') fail(404, 'Партнёр не найден');
    const offset = Math.max(-4, Math.min(8, parseInt(query.week || '0', 10) || 0));
    const monday = weekStart(now(), offset);
    const planned = store.meetings.filter((m) => m.status === 'planned');
    const cells = [];
    DAYS.forEach((day, di) => {
      BLOCKS.forEach((hour) => {
        const start = cellIso(monday, di, hour);
        const end = cellIso(monday, di, hour + 2);
        const s = new Date(start);
        const e = new Date(end);
        const clash = planned.some(
          (m) => [m.teacherId, m.learnerId].some((id) => id === me.id || id === partner.id) && new Date(m.start) < e && s < new Date(m.end),
        );
        let status = 'off';
        if (s > now() && freeInBlock(me, day, hour) && freeInBlock(partner, day, hour)) status = clash ? 'busy' : 'free';
        else if (clash) status = 'busy';
        cells.push({ day, hour, start, end, status });
      });
    });
    const dates = DAYS.map((_, di) => cellIso(monday, di, 0).slice(0, 10));
    return { payload: { partner: publicUser(partner), blocks: BLOCKS, days: DAYS, dates, cells } };
  });

  route('GET', '/api/meetings', ({ req }) => {
    const me = auth(req);
    const list = store.meetings
      .filter((m) => m.teacherId === me.id || m.learnerId === me.id)
      .map((m) => meetingView(m, me))
      .sort((a, b) => a.start.localeCompare(b.start));
    return { payload: { meetings: list } };
  });

  route('GET', '/api/meetings/(?<id>\\w+)', ({ req, params }) => {
    const me = auth(req);
    const m = store.meetings.find((x) => x.id === params.id);
    if (!m || (m.teacherId !== me.id && m.learnerId !== me.id)) fail(404, 'Занятие не найдено');
    return { payload: meetingView(m, me) };
  });

  route('POST', '/api/meetings', ({ req, body }) => {
    const me = auth(req);
    const partner = byId(body.partnerId);
    if (!partner || partner.role !== 'user' || partner.status === 'blocked') fail(404, 'Партнёр не найден');
    let meeting;
    try {
      meeting = createMeeting(store.meetings, {
        teacherId: body.iAmTeacher ? me.id : partner.id,
        learnerId: body.iAmTeacher ? partner.id : me.id,
        topic: typeof body.topic === 'string' ? body.topic.slice(0, 200) : '',
        start: body.start,
        end: body.end,
      });
    } catch (err) {
      fail(409, err.message);
    }
    if (new Date(meeting.start) <= now()) fail(409, 'Нельзя записаться на прошедшее время');
    meeting.format = FORMATS.includes(body.format) ? body.format : 'video';
    store.meetings.push(meeting);
    store.save();
    return { status: 201, payload: meetingView(meeting, me) };
  });

  route('DELETE', '/api/meetings/(?<id>\\w+)', ({ req, params }) => {
    const me = auth(req);
    const m = store.meetings.find((x) => x.id === params.id);
    if (!m || (m.teacherId !== me.id && m.learnerId !== me.id)) fail(404, 'Занятие не найдено');
    try {
      store.meetings = cancelMeeting(store.meetings, m.id, now());
    } catch (err) {
      fail(409, err.message);
    }
    store.save();
    return { payload: meetingView(store.meetings.find((x) => x.id === m.id), me) };
  });

  // ---------- Чат комнаты ----------
  const roomMeeting = (req, id) => {
    const me = auth(req);
    const m = store.meetings.find((x) => x.id === id);
    if (!m || (m.teacherId !== me.id && m.learnerId !== me.id)) fail(404, 'Занятие не найдено');
    return { me, m };
  };

  route('GET', '/api/meetings/(?<id>\\w+)/messages', ({ req, params, query }) => {
    const { m } = roomMeeting(req, params.id);
    const after = Number(query.after) || 0;
    const list = store.messages.filter((x) => x.meetingId === m.id && x.seq > after);
    return { payload: { messages: list } };
  });

  route('POST', '/api/meetings/(?<id>\\w+)/messages', ({ req, params, body }) => {
    const { me, m } = roomMeeting(req, params.id);
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text) fail(400, 'Пустое сообщение');
    const msg = { id: store.nextId('c', store.messages), seq: store.messages.length + 1, meetingId: m.id, authorId: me.id, text: text.slice(0, 1000), at: now().toISOString() };
    store.messages.push(msg);
    store.save();
    return { status: 201, payload: msg };
  });

  // ---------- Отзывы и жалобы ----------
  route('POST', '/api/reviews', ({ req, body }) => {
    const me = auth(req);
    const m = store.meetings.find((x) => x.id === body.meetingId);
    if (!m || (m.teacherId !== me.id && m.learnerId !== me.id)) fail(404, 'Занятие не найдено');
    const stars = Number(body.stars);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) fail(400, 'Оценка — от 1 до 5');
    if (store.reviews.some((r) => r.meetingId === m.id && r.fromId === me.id)) fail(409, 'Отзыв по этому занятию уже оставлен');
    const toId = m.teacherId === me.id ? m.learnerId : m.teacherId;
    const target = byId(toId);
    const review = {
      id: store.nextId('v', store.reviews),
      meetingId: m.id,
      fromId: me.id,
      toId,
      stars,
      tags: (Array.isArray(body.tags) ? body.tags : []).filter((t) => TAGS.includes(t)),
      comment: typeof body.comment === 'string' ? body.comment.slice(0, 1000) : '',
      at: now().toISOString(),
    };
    store.reviews.push(review);
    target.rating = ((target.rating || 0) * (target.ratingVotes || 0) + stars) / ((target.ratingVotes || 0) + 1);
    target.ratingVotes = (target.ratingVotes || 0) + 1;
    if (m.status === 'planned') m.status = 'completed';
    store.save();
    return { status: 201, payload: review };
  });

  route('POST', '/api/reports', ({ req, body }) => {
    const me = auth(req);
    const target = byId(body.targetId);
    if (!target || target.id === me.id) fail(400, 'Некорректный получатель жалобы');
    if (typeof body.reason !== 'string' || !body.reason.trim()) fail(400, 'Укажите причину жалобы');
    const report = {
      id: store.nextId('r', store.reports),
      reporterId: me.id,
      targetId: target.id,
      reason: body.reason.trim().slice(0, 120),
      text: typeof body.text === 'string' ? body.text.slice(0, 1000) : '',
      status: 'open',
      resolution: null,
      createdAt: now().toISOString(),
    };
    store.reports.push(report);
    store.save();
    return { status: 201, payload: report };
  });

  // ---------- Администрирование ----------
  route('GET', '/api/admin/stats', ({ req }) => {
    adminOnly(req);
    const people = store.users.filter((u) => u.role === 'user');
    const weekAgo = now().getTime() - 7 * 24 * 3600 * 1000;
    const registrations = [];
    for (let i = 13; i >= 0; i -= 1) {
      const day = new Date(now().getTime() - i * 24 * 3600 * 1000).toISOString().slice(0, 10);
      registrations.push({ date: day, count: people.filter((u) => u.createdAt.slice(0, 10) === day).length });
    }
    const counts = new Map();
    people.forEach((u) => [...u.teach, ...u.learn].forEach((s) => counts.set(s.subject, (counts.get(s.subject) || 0) + 1)));
    const topSubjects = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5).map(([subject, count]) => ({ subject, count }));
    const rated = people.filter((u) => u.rating > 0);
    return {
      payload: {
        users: people.length,
        newThisWeek: people.filter((u) => new Date(u.createdAt).getTime() >= weekAgo).length,
        meetings: store.meetings.filter((m) => m.status !== 'cancelled').length,
        openReports: store.reports.filter((r) => r.status === 'open').length,
        avgRating: rated.length ? Math.round((rated.reduce((s, u) => s + u.rating, 0) / rated.length) * 10) / 10 : 0,
        registrations,
        topSubjects,
        latestReports: store.reports.slice(-3).reverse().map((r) => reportView(r)),
      },
    };
  });

  const reportView = (r) => ({
    ...r,
    reporterName: (byId(r.reporterId) || {}).name || '—',
    targetName: (byId(r.targetId) || {}).name || '—',
    targetStatus: (byId(r.targetId) || {}).status,
  });

  route('GET', '/api/admin/users', ({ req, query }) => {
    adminOnly(req);
    const q = norm(query.q || '');
    const list = store.users
      .filter((u) => u.role === 'user')
      .filter((u) => !query.status || u.status === query.status)
      .filter((u) => !q || norm(u.name).includes(q) || norm(u.email).includes(q))
      .map((u) => ({ id: u.id, name: u.name, email: u.email, status: u.status, rating: Math.round(u.rating * 10) / 10, createdAt: u.createdAt, warnings: u.warnings || 0 }));
    return { payload: { users: list } };
  });

  route('PATCH', '/api/admin/users/(?<id>[\\w-]+)', ({ req, params, body }) => {
    adminOnly(req);
    const user = byId(params.id);
    if (!user || user.role !== 'user') fail(404, 'Пользователь не найден');
    if (!['active', 'pending', 'blocked'].includes(body.status)) fail(400, 'Недопустимый статус');
    user.status = body.status;
    store.save();
    return { payload: { id: user.id, status: user.status } };
  });

  route('GET', '/api/admin/reports', ({ req, query }) => {
    adminOnly(req);
    const list = store.reports.filter((r) => !query.status || r.status === query.status).map(reportView).reverse();
    return { payload: { reports: list } };
  });

  route('PATCH', '/api/admin/reports/(?<id>\\w+)', ({ req, params, body }) => {
    adminOnly(req);
    const report = store.reports.find((r) => r.id === params.id);
    if (!report) fail(404, 'Жалоба не найдена');
    if (report.status !== 'open') fail(409, 'Жалоба уже обработана');
    const target = byId(report.targetId);
    if (body.action === 'reject') report.status = 'rejected';
    else if (body.action === 'warn') {
      report.status = 'warned';
      if (target) target.warnings = (target.warnings || 0) + 1;
    } else if (body.action === 'block') {
      report.status = 'blocked';
      if (target) target.status = 'blocked';
    } else fail(400, 'Неизвестное действие');
    report.resolution = typeof body.comment === 'string' ? body.comment.slice(0, 1000) : '';
    report.resolvedAt = now().toISOString();
    store.save();
    return { payload: reportView(report) };
  });

  /** Возвращает {status, payload} или null, если маршрут не найден. */
  return async function handle(req, pathname, query, readJson) {
    for (const r of routes) {
      if (r.method !== req.method) continue;
      const m = r.re.exec(pathname);
      if (!m) continue;
      const body = req.method === 'GET' || req.method === 'DELETE' ? {} : await readJson();
      try {
        const out = r.handler({ req, params: m.groups || {}, query, body: body && typeof body === 'object' ? body : {} });
        return { status: 200, ...out };
      } catch (err) {
        if (err instanceof HttpError) return { status: err.status, payload: { error: err.message } };
        throw err;
      }
    }
    return null;
  };
}

module.exports = { createApi, GOALS, TAGS };
