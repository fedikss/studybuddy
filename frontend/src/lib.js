export const LEVELS = { beginner: 'Начальный', intermediate: 'Средний', advanced: 'Продвинутый' };
export const GOALS = { exam: 'Подготовка к экзамену', skill: 'Освоить навык', project: 'Проект', interview: 'Собеседование', hobby: 'Для себя' };
export const FORMATS = { video: 'Видео', chat: 'Чат' };
export const DAYS = { Mon: 'Пн', Tue: 'Вт', Wed: 'Ср', Thu: 'Чт', Fri: 'Пт', Sat: 'Сб', Sun: 'Вс' };
export const USER_STATUS = { active: 'Активен', pending: 'Ожидает верификации', blocked: 'Заблокирован' };
export const REPORT_STATUS = { open: 'Открыта', rejected: 'Отклонена', warned: 'Предупреждение', blocked: 'Заблокирован' };
export const REVIEW_TAGS = ['Понятно объясняет', 'Пунктуален', 'Хорошо подготовился', 'Дружелюбный', 'Полезные материалы'];

/** "Mon-18" → "Пн 18:00" */
export function slotLabel(slot) {
  const [day, hour] = String(slot).split('-');
  return `${DAYS[day] || day} ${hour}:00`;
}

/** Обратное преобразование: ("Mon", 18) → "Mon-18" */
export const slotKey = (day, hour) => `${day}-${String(hour).padStart(2, '0')}`;

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

export function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export const formatTimeRange = (start, end) => {
  const t = (iso) => new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  return `${t(start)}–${t(end)}`;
};

/** "mm:ss" для таймера занятия */
export function formatTimer(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

/** Проверка шага 1 регистрации на клиенте (дублирует серверные правила) */
export function validateAccount({ name, email, password }) {
  const errors = {};
  if (!name || !name.trim()) errors.name = 'Укажите имя';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')) errors.email = 'Некорректный e-mail';
  if (!password || password.length < 8) errors.password = 'Не короче 8 символов';
  return errors;
}
