import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { get, post, put } from '../api.js';
import { Avatar, ErrorBox, Field, SkillPicker, SUBJECTS } from '../components/ui.jsx';
import { FORMATS, GOALS, LEVELS, formatDate, slotLabel } from '../lib.js';

export default function Profile() {
  const { id } = useParams();
  const { user, setUser } = useAuth();
  const own = !id || id === user.id;
  return own ? <OwnProfile user={user} setUser={setUser} /> : <PublicProfile id={id} />;
}

function OwnProfile({ user, setUser }) {
  const [form, setForm] = useState({ name: user.name, about: user.about || '', goal: user.goal || 'skill', teach: user.teach, learn: user.learn });
  const [msg, setMsg] = useState({ ok: '', error: '' });
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    get(`/api/users/${user.id}`).then((d) => setReviews(d.reviews)).catch(() => {});
  }, [user.id]);

  async function save(e) {
    e.preventDefault();
    setMsg({ ok: '', error: '' });
    try {
      setUser(await put('/api/me', form));
      setMsg({ ok: 'Профиль сохранён', error: '' });
    } catch (err) {
      setMsg({ ok: '', error: err.message });
    }
  }

  return (
    <div className="col" style={{ gap: 20 }}>
      <div className="row">
        <Avatar name={user.name} size="lg" />
        <div>
          <h1>{user.name}</h1>
          <span className="muted">{user.email} · рейтинг ★ {user.rating || '—'}</span>
        </div>
      </div>
      <div className="grid2">
        <form className="card col" onSubmit={save}>
          <h2>Мой профиль</h2>
          <ErrorBox>{msg.error}</ErrorBox>
          {msg.ok && <div className="ok-alert">{msg.ok}</div>}
          <Field label="Имя"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="О себе"><textarea rows={3} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} /></Field>
          <Field label="Цель обучения">
            <select value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })}>
              {Object.entries(GOALS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <SkillPicker label="Могу научить" items={form.teach} onChange={(teach) => setForm({ ...form, teach })} suggestions={SUBJECTS} />
          <SkillPicker label="Хочу изучить" items={form.learn} onChange={(learn) => setForm({ ...form, learn })} suggestions={SUBJECTS} />
          <button className="btn primary">Сохранить</button>
        </form>
        <div className="col">
          <div className="card">
            <h2>Расписание</h2>
            <div className="row wrap" style={{ gap: 6 }}>{user.slots.map((s) => <span key={s} className="chip gray">{slotLabel(s)}</span>)}</div>
            <p className="muted small">Формат занятий: {user.formats.map((f) => FORMATS[f]).join(', ')}</p>
          </div>
          <ReviewList reviews={reviews} />
        </div>
      </div>
    </div>
  );
}

function ReviewList({ reviews }) {
  return (
    <div className="card">
      <h2>Отзывы</h2>
      {reviews.length === 0 && <span className="muted">Отзывов пока нет</span>}
      {reviews.map((r) => (
        <div key={r.id} style={{ borderTop: '1px solid var(--card-line)', padding: '10px 0' }}>
          <div className="row"><strong>{r.fromName}</strong><span style={{ color: '#fab005' }}>{'★'.repeat(r.stars)}</span><span className="muted small right">{formatDate(r.at)}</span></div>
          <div className="row wrap" style={{ gap: 6, margin: '4px 0' }}>{r.tags.map((t) => <span key={t} className="chip gray">{t}</span>)}</div>
          {r.comment && <div>{r.comment}</div>}
        </div>
      ))}
    </div>
  );
}

function PublicProfile({ id }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);

  useEffect(() => {
    get(`/api/users/${id}`).then(setData).catch((e) => setError(e.message));
  }, [id]);

  async function sendReport(e) {
    e.preventDefault();
    try {
      await post('/api/reports', { targetId: id, reason: report.reason, text: report.text });
      setReport({ sent: true });
    } catch (err) {
      setReport({ ...report, error: err.message });
    }
  }

  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!data) return <span className="muted">Загрузка…</span>;
  return (
    <div className="col" style={{ gap: 20 }}>
      <div className="row">
        <Avatar name={data.name} size="lg" />
        <div><h1>{data.name}</h1><span className="muted">★ {data.rating || '—'} · {GOALS[data.goal]}</span></div>
        <Link className="btn primary right" to={`/calendar/${data.id}`}>Записаться на занятие</Link>
      </div>
      <div className="grid2">
        <div className="card col">
          {data.about && <p style={{ margin: 0 }}>{data.about}</p>}
          <div><strong>Может научить</strong><div className="row wrap" style={{ gap: 6, marginTop: 6 }}>{data.teach.map((t) => <span key={t.subject} className="chip">{t.subject} · {LEVELS[t.level]}</span>)}</div></div>
          <div><strong>Хочет изучить</strong><div className="row wrap" style={{ gap: 6, marginTop: 6 }}>{data.learn.map((t) => <span key={t.subject} className="chip gray">{t.subject} · {LEVELS[t.level]}</span>)}</div></div>
          <div className="row wrap" style={{ gap: 6 }}>{data.slots.map((s) => <span key={s} className="chip gray">{slotLabel(s)}</span>)}</div>
          {report?.sent ? <div className="ok-alert">Жалоба отправлена модератору</div> : report ? (
            <form className="col" onSubmit={sendReport}>
              <ErrorBox>{report.error}</ErrorBox>
              <input placeholder="Причина (например, неявка)" value={report.reason || ''} onChange={(e) => setReport({ ...report, reason: e.target.value })} required />
              <textarea rows={3} placeholder="Подробности" value={report.text || ''} onChange={(e) => setReport({ ...report, text: e.target.value })} />
              <div className="row"><button className="btn danger sm">Отправить жалобу</button><button type="button" className="btn sm" onClick={() => setReport(null)}>Отмена</button></div>
            </form>
          ) : <button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setReport({})}>Пожаловаться</button>}
        </div>
        <ReviewList reviews={data.reviews} />
      </div>
    </div>
  );
}
