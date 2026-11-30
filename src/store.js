'use strict';

const fs = require('node:fs');
const { hashPassword } = require('./auth');

const DEMO_PASSWORD = 'studybuddy1';
const ADMIN = { email: 'admin@studybuddy.ru', password: 'admin12345', name: 'Администратор' };
const DAY_MS = 24 * 3600 * 1000;

/**
 * Хранилище данных в памяти с необязательным сохранением в JSON-файл.
 * Для MVP этого достаточно; интерфейс (users/meetings/…) легко заменить на БД.
 */
function createStore({ profiles = [], file = null, now = () => new Date() } = {}) {
  let state = null;
  if (file && fs.existsSync(file)) {
    try {
      state = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      state = null;
    }
  }
  if (!state) state = seed(profiles, now());

  const store = {
    get users() {
      return state.users;
    },
    get meetings() {
      return state.meetings;
    },
    set meetings(list) {
      state.meetings = list;
    },
    get messages() {
      return state.messages;
    },
    get reviews() {
      return state.reviews;
    },
    get reports() {
      return state.reports;
    },
    nextId(prefix, list) {
      const max = list.reduce((m, x) => Math.max(m, Number(String(x.id).slice(prefix.length)) || 0), 0);
      return `${prefix}${max + 1}`;
    },
    save() {
      if (file) fs.writeFileSync(file, JSON.stringify(state, null, 2));
    },
  };
  store.save();
  return store;
}

function seed(profiles, now) {
  const hash = hashPassword(DEMO_PASSWORD);
  const users = profiles.map((p, i) => ({
    goal: 'exam',
    about: '',
    status: 'active',
    role: 'user',
    warnings: 0,
    ratingVotes: 5,
    createdAt: new Date(now.getTime() - (20 - i * 3) * DAY_MS).toISOString(),
    ...p,
    passHash: hash,
  }));
  users.push({
    id: 'admin',
    name: ADMIN.name,
    email: ADMIN.email,
    role: 'admin',
    status: 'active',
    passHash: hashPassword(ADMIN.password),
    teach: [],
    learn: [],
    slots: [],
    formats: [],
    rating: 0,
    ratingVotes: 0,
    warnings: 0,
    createdAt: new Date(now.getTime() - 30 * DAY_MS).toISOString(),
  });

  const has = (id) => users.some((u) => u.id === id);
  const reports = [];
  if (has('u4') && has('u1')) {
    reports.push({
      id: 'r1',
      reporterId: 'u1',
      targetId: 'u4',
      reason: 'Неявка на занятие',
      text: 'Партнёр не пришёл на согласованное занятие и не ответил в чате.',
      status: 'open',
      resolution: null,
      createdAt: new Date(now.getTime() - 2 * DAY_MS).toISOString(),
    });
  }
  if (has('u5') && has('u2')) {
    reports.push({
      id: 'r2',
      reporterId: 'u2',
      targetId: 'u5',
      reason: 'Грубое общение',
      text: 'Во время занятия партнёр позволял себе грубые высказывания.',
      status: 'open',
      resolution: null,
      createdAt: new Date(now.getTime() - 1 * DAY_MS).toISOString(),
    });
  }
  return { users, meetings: [], messages: [], reviews: [], reports };
}

module.exports = { createStore, DEMO_PASSWORD, ADMIN };
