import { useEffect, useState, useCallback } from 'react';
import { get, patch } from '../../api.js';
import { ErrorBox, StatusTag } from '../../components/ui.jsx';
import { formatDate } from '../../lib.js';

export default function Moderation() {
  const [reports, setReports] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => get('/api/admin/reports').then((d) => {
    setReports(d.reports);
    setSelectedId((id) => id || d.reports.find((r) => r.status === 'open')?.id || d.reports[0]?.id || null);
  }).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const current = reports?.find((r) => r.id === selectedId);

  async function resolve(action) {
    setError('');
    try {
      await patch(`/api/admin/reports/${current.id}`, { action, comment });
      setComment('');
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="col" style={{ gap: 20 }}>
      <div><h1>Модерация</h1><span className="muted">Жалобы пользователей</span></div>
      <ErrorBox>{error}</ErrorBox>
      <div className="search-layout" style={{ gridTemplateColumns: '340px 1fr' }}>
        <div className="card col" style={{ padding: 12, gap: 6 }}>
          {reports === null && <span className="muted">Загрузка…</span>}
          {reports?.length === 0 && <span className="muted">Жалоб нет</span>}
          {reports?.map((r) => (
            <button key={r.id} onClick={() => setSelectedId(r.id)} className="btn" style={{ textAlign: 'left', borderColor: r.id === selectedId ? 'var(--blue)' : undefined, background: r.id === selectedId ? 'var(--blue-soft)' : '#fff' }}>
              <div className="row"><strong>{r.targetName}</strong><span className="right"><StatusTag kind="report" status={r.status} /></span></div>
              <div className="muted small" style={{ fontWeight: 400 }}>{r.reason} · {formatDate(r.createdAt)}</div>
            </button>
          ))}
        </div>

        <div className="card col">
          {!current ? <span className="muted">Выберите жалобу</span> : (
            <>
              <div className="row"><h2 style={{ margin: 0 }}>{current.reason}</h2><span className="right"><StatusTag kind="report" status={current.status} /></span></div>
              <div className="muted small">От: {current.reporterName} · На: {current.targetName} (<StatusTag status={current.targetStatus} />) · {formatDate(current.createdAt)}</div>
              <p style={{ margin: 0 }}>{current.text || 'Без описания'}</p>
              {current.status === 'open' ? (
                <>
                  <textarea rows={3} placeholder="Комментарий модератора" value={comment} onChange={(e) => setComment(e.target.value)} />
                  <div className="row">
                    <button className="btn" onClick={() => resolve('reject')}>Отклонить</button>
                    <button className="btn warn" onClick={() => resolve('warn')}>Предупредить</button>
                    <button className="btn danger" onClick={() => resolve('block')}>Заблокировать</button>
                  </div>
                </>
              ) : <div className="ok-alert">Решение: {current.resolution || 'без комментария'}</div>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
