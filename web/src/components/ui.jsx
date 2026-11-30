import { useState } from 'react';
import { LEVELS, initials, USER_STATUS, REPORT_STATUS } from '../lib.js';

export const Avatar = ({ name, size }) => <div className={`avatar ${size || ''}`}>{initials(name)}</div>;

export const StatusTag = ({ status, kind = 'user' }) => (
  <span className={`tag ${status}`}>{(kind === 'user' ? USER_STATUS : REPORT_STATUS)[status] || status}</span>
);

export const ErrorBox = ({ children }) => (children ? <div className="alert" role="alert">{children}</div> : null);

export function Field({ label, error, children }) {
  return (
    <label className="field">
      {label}
      {children}
      {error && <span className="err">{error}</span>}
    </label>
  );
}

export function Stars({ value, onChange }) {
  return (
    <div className="stars" role="radiogroup" aria-label="Оценка">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" className={n <= value ? 'on' : ''} onClick={() => onChange(n)} aria-label={`${n} из 5`}>
          ★
        </button>
      ))}
    </div>
  );
}

/** Предметы с уровнем: список «чипов» и строка добавления (экран регистрации и профиля). */
export function SkillPicker({ label, items, onChange, suggestions = [] }) {
  const [subject, setSubject] = useState('');
  const [level, setLevel] = useState('intermediate');
  const add = () => {
    const name = subject.trim();
    if (!name || items.some((i) => i.subject.toLowerCase() === name.toLowerCase())) return;
    onChange([...items, { subject: name, level }]);
    setSubject('');
  };
  return (
    <div className="col" style={{ gap: 8 }}>
      <strong>{label}</strong>
      <div className="row wrap" style={{ gap: 6 }}>
        {items.length === 0 && <span className="muted small">Пока ничего не добавлено</span>}
        {items.map((it) => (
          <span key={it.subject} className="chip">
            {it.subject} · {LEVELS[it.level]}
            <button type="button" aria-label={`Удалить ${it.subject}`} onClick={() => onChange(items.filter((x) => x !== it))}>×</button>
          </span>
        ))}
      </div>
      <div className="row">
        <input list={`sg-${label}`} placeholder="Предмет" value={subject} onChange={(e) => setSubject(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} />
        <datalist id={`sg-${label}`}>{suggestions.map((s) => <option key={s} value={s} />)}</datalist>
        <select value={level} onChange={(e) => setLevel(e.target.value)} style={{ width: 160 }}>
          {Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button type="button" className="btn" onClick={add}>Добавить</button>
      </div>
    </div>
  );
}

export const SUBJECTS = ['Python', 'Математический анализ', 'Алгоритмы', 'SQL', 'Английский', 'Статистика', 'Машинное обучение', 'Физика'];
