import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { get, del } from '../api.js';
import { Avatar, ErrorBox } from '../components/ui.jsx';
import { FORMATS, formatDateTime, formatTimeRange } from '../lib.js';

const STATUS = { planned: 'Запланировано', cancelled: 'Отменено', completed: 'Проведено' };

export default function Meetings() {
  const [params] = useSearchParams();
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => get('/api/meetings').then((d) => setList(d.meetings)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  async function cancel(id) {
    setError('');
    try { await del(`/api/meetings/${id}`); load(); } catch (e) { setError(e.message); }
  }

  return (
    <div className="col" style={{ gap: 20 }}>
      <div><h1>Мои занятия</h1><span className="muted">Предстоящие и прошедшие занятия</span></div>
      {params.get('created') && <div className="ok-alert">Вы записаны на занятие. Партнёр увидит его в своём списке.</div>}
      <ErrorBox>{error}</ErrorBox>
      {list === null && <span className="muted">Загрузка…</span>}
      {list && list.length === 0 && <div className="card muted">Занятий пока нет. <Link to="/search">Найти партнёра</Link></div>}
      {list && list.map((m) => (
        <div key={m.id} className="card row">
          <Avatar name={m.partner?.name} />
          <div className="col" style={{ gap: 2 }}>
            <strong>{m.topic || 'Без темы'}</strong>
            <span className="muted small">{m.partner?.name} · {m.myRole === 'teacher' ? 'вы преподаёте' : 'вы учитесь'} · {FORMATS[m.format] || 'Видео'}</span>
            <span className="small">{formatDateTime(m.start)} ({formatTimeRange(m.start, m.end)})</span>
          </div>
          <span className={`tag ${m.status === 'planned' ? 'pending' : m.status === 'completed' ? 'active' : 'rejected'} right`}>{STATUS[m.status]}</span>
          {m.status !== 'cancelled' && <Link className="btn primary sm" to={`/room/${m.id}`}>В комнату</Link>}
          {m.status !== 'cancelled' && <Link className="btn sm" to={`/review/${m.id}`}>Отзыв</Link>}
          {m.status === 'planned' && <button className="btn sm" onClick={() => cancel(m.id)}>Отменить</button>}
        </div>
      ))}
    </div>
  );
}
