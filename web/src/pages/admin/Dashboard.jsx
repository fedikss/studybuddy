import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { get } from '../../api.js';
import { ErrorBox, StatusTag } from '../../components/ui.jsx';
import { formatDate } from '../../lib.js';

const Kpi = ({ label, value, hint }) => (
  <div className="card">
    <div className="muted small">{label}</div>
    <div style={{ fontSize: 28, fontWeight: 700 }}>{value}</div>
    {hint && <div className="muted small">{hint}</div>}
  </div>
);

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { get('/api/admin/stats').then(setS).catch((e) => setError(e.message)); }, []);

  if (!s) return error ? <ErrorBox>{error}</ErrorBox> : <span className="muted">Загрузка…</span>;
  const maxReg = Math.max(1, ...s.registrations.map((r) => r.count));
  const maxSubj = Math.max(1, ...s.topSubjects.map((t) => t.count));

  return (
    <div className="col" style={{ gap: 20 }}>
      <div><h1>Дашборд</h1><span className="muted">Состояние платформы</span></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <Kpi label="Пользователей" value={s.users} hint={`+${s.newThisWeek} за неделю`} />
        <Kpi label="Занятий запланировано" value={s.meetings} />
        <Kpi label="Открытых жалоб" value={s.openReports} />
        <Kpi label="Средний рейтинг" value={s.avgRating} />
      </div>

      <div className="grid2">
        <div className="card">
          <h2>Регистрации за 14 дней</h2>
          <div className="row" style={{ alignItems: 'flex-end', height: 160, gap: 6 }} role="img" aria-label="График регистраций">
            {s.registrations.map((r) => (
              <div key={r.date} title={`${formatDate(r.date)}: ${r.count}`} style={{ flex: 1, height: `${Math.max(4, (r.count / maxReg) * 100)}%`, background: r.count ? 'var(--blue)' : '#d5d9e0', borderRadius: 4 }} />
            ))}
          </div>
          <div className="row small muted" style={{ justifyContent: 'space-between' }}><span>{formatDate(s.registrations[0].date)}</span><span>{formatDate(s.registrations[13].date)}</span></div>
        </div>
        <div className="card col">
          <h2>Популярные предметы</h2>
          {s.topSubjects.map((t) => (
            <div key={t.subject}>
              <div className="row small"><span>{t.subject}</span><span className="right muted">{t.count}</span></div>
              <div className="progress"><i style={{ width: `${(t.count / maxSubj) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="row"><h2 style={{ margin: 0 }}>Последние жалобы</h2><Link className="right" to="/admin/moderation">Все жалобы</Link></div>
        <table>
          <thead><tr><th>Дата</th><th>На кого</th><th>Причина</th><th>Статус</th></tr></thead>
          <tbody>
            {s.latestReports.map((r) => (
              <tr key={r.id}><td>{formatDate(r.createdAt)}</td><td>{r.targetName}</td><td>{r.reason}</td><td><StatusTag kind="report" status={r.status} /></td></tr>
            ))}
            {s.latestReports.length === 0 && <tr><td colSpan="4" className="muted">Жалоб нет</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
