import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { get, qs } from '../api.js';
import { Avatar, ErrorBox, SUBJECTS } from '../components/ui.jsx';
import { FORMATS, GOALS, LEVELS, slotLabel } from '../lib.js';

const TIMES = { morning: 'Утро (до 12:00)', day: 'День (12–18)', evening: 'Вечер (после 18:00)' };

export default function Search() {
  const [filters, setFilters] = useState({ subject: '', level: '', goal: '', time: '', format: '', minRating: '' });
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      get(`/api/search${qs(filters)}`).then((d) => { setResults(d.results); setError(''); }).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(timer);
  }, [filters]);

  const set = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });
  const select = (key, options, any) => (
    <select value={filters[key]} onChange={set(key)}>
      <option value="">{any}</option>
      {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </select>
  );

  return (
    <div className="col" style={{ gap: 20 }}>
      <div><h1>Поиск партнёров</h1><span className="muted">Подбираем тех, кто может научить вас и кому можете помочь вы</span></div>
      <div className="search-layout">
        <aside className="card col">
          <h3>Фильтры</h3>
          <label className="field">Предмет
            <input list="subjects" placeholder="Любой (по моим целям)" value={filters.subject} onChange={set('subject')} />
            <datalist id="subjects">{SUBJECTS.map((s) => <option key={s} value={s} />)}</datalist>
          </label>
          <label className="field">Уровень партнёра{select('level', LEVELS, 'Любой')}</label>
          <label className="field">Цель{select('goal', GOALS, 'Любая')}</label>
          <label className="field">Время{select('time', TIMES, 'Любое')}</label>
          <label className="field">Формат{select('format', FORMATS, 'Любой')}</label>
          <label className="field">Рейтинг от
            <select value={filters.minRating} onChange={set('minRating')}>
              <option value="">Любой</option><option value="4">4.0+</option><option value="4.5">4.5+</option><option value="4.8">4.8+</option>
            </select>
          </label>
          <button className="btn" onClick={() => setFilters({ subject: '', level: '', goal: '', time: '', format: '', minRating: '' })}>Сбросить</button>
        </aside>

        <section className="col">
          <ErrorBox>{error}</ErrorBox>
          {results === null && <span className="muted">Ищем…</span>}
          {results && results.length === 0 && <div className="card muted">Никого не нашли. Попробуйте ослабить фильтры или добавить свободные слоты в профиле.</div>}
          {results && results.map((r) => (
            <div key={r.id} className="card match">
              <Avatar name={r.name} />
              <div className="col" style={{ gap: 6 }}>
                <div className="row"><Link to={`/profile/${r.id}`}><strong>{r.name}</strong></Link><span className="muted small">★ {r.rating} · {GOALS[r.goal]}</span></div>
                <div className="row wrap" style={{ gap: 6 }}>
                  {(r.teaches.length ? r.teaches : r.teach).map((t) => <span key={t.subject} className="chip">{t.subject} · {LEVELS[t.level]}</span>)}
                </div>
                <div className="row wrap" style={{ gap: 6 }}>
                  <span className="muted small">Общее время:</span>
                  {r.commonSlots.map((s) => <span key={s} className="chip gray">{slotLabel(s)}</span>)}
                </div>
              </div>
              <div className="col" style={{ alignItems: 'flex-end', gap: 8 }}>
                <div className={`percent ${r.percent < 70 ? 'mid' : ''}`}>{r.percent}%<div className="muted small" style={{ fontWeight: 400 }}>совпадение</div></div>
                <Link className="btn primary sm" to={`/calendar/${r.id}`}>Записаться</Link>
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
