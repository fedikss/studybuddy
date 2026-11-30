import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { get, post } from '../api.js';
import { Avatar, ErrorBox, Field } from '../components/ui.jsx';
import { DAYS, FORMATS, formatDateTime, formatTimeRange } from '../lib.js';

export default function Calendar() {
  const { partnerId } = useParams();
  const navigate = useNavigate();
  const [week, setWeek] = useState(0);
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ topic: '', format: 'video' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    get(`/api/calendar?partnerId=${partnerId}&week=${week}`).then(setData).catch((e) => setError(e.message));
  }, [partnerId, week]);
  useEffect(load, [load]);

  async function book(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const m = await post('/api/meetings', { partnerId, start: selected.start, end: selected.end, topic: form.topic, format: form.format });
      navigate(`/meetings?created=${m.id}`);
    } catch (err) {
      setError(err.message);
      setSelected(null);
      load();
    } finally {
      setBusy(false);
    }
  }

  if (!data) return error ? <ErrorBox>{error}</ErrorBox> : <span className="muted">Загрузка…</span>;
  const cell = (day, hour) => data.cells.find((c) => c.day === day && c.hour === hour);

  return (
    <div className="col" style={{ gap: 20 }}>
      <div className="row">
        <Avatar name={data.partner.name} />
        <div><h1>Запись на занятие</h1><span className="muted">Партнёр: <Link to={`/profile/${data.partner.id}`}>{data.partner.name}</Link></span></div>
      </div>
      <div className="search-layout" style={{ gridTemplateColumns: '1fr 300px' }}>
        <div className="card col">
          <div className="row">
            <button className="btn sm" onClick={() => setWeek(week - 1)} disabled={week <= -1}>‹</button>
            <strong>Неделя {data.dates[0].slice(8)}.{data.dates[0].slice(5, 7)} – {data.dates[6].slice(8)}.{data.dates[6].slice(5, 7)}</strong>
            <button className="btn sm" onClick={() => setWeek(week + 1)}>›</button>
            <div className="legend right"><span><i style={{ background: '#e6f4ea' }} />Свободно</span><span><i style={{ background: '#fdecec' }} />Занято</span><span><i style={{ background: 'var(--blue)' }} />Выбрано</span></div>
          </div>
          <div className="cal">
            <div />
            {data.days.map((d, i) => <div key={d} className="hd">{DAYS[d]}<small>{data.dates[i].slice(8)}.{data.dates[i].slice(5, 7)}</small></div>)}
            {data.blocks.map((h) => (
              <Row key={h} hour={h} days={data.days} cell={cell} selected={selected} onPick={(c) => { setSelected(c); setError(''); }} />
            ))}
          </div>
        </div>

        <form className="card col" onSubmit={book}>
          <h2>Детали занятия</h2>
          <ErrorBox>{error}</ErrorBox>
          {selected ? <div className="ok-alert">{formatDateTime(selected.start)} ({formatTimeRange(selected.start, selected.end)})</div> : <span className="muted">Выберите свободный слот в календаре</span>}
          <Field label="Тема"><input value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="Например, пределы и производные" /></Field>
          <Field label="Формат">
            <select value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })}>
              {Object.entries(FORMATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <button className="btn primary" disabled={!selected || busy}>Записаться</button>
        </form>
      </div>
    </div>
  );
}

function Row({ hour, days, cell, selected, onPick }) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    <>
      <div className="tm">{pad(hour)}–{pad(hour + 2)}</div>
      {days.map((d) => {
        const c = cell(d, hour);
        const isSel = selected && selected.start === c.start;
        const cls = isSel ? 'selected' : c.status;
        return (
          <button key={d} className={`cell ${cls}`} disabled={c.status !== 'free'} onClick={() => onPick(c)} aria-label={`${DAYS[d]} ${pad(hour)}:00 — ${c.status}`}>
            {isSel ? '✓' : c.status === 'free' ? 'Свободно' : c.status === 'busy' ? 'Занято' : ''}
          </button>
        );
      })}
    </>
  );
}
