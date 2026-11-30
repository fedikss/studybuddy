import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { get, post } from '../api.js';
import { Avatar, ErrorBox, Field, Stars } from '../components/ui.jsx';
import { REVIEW_TAGS } from '../lib.js';

export default function Review() {
  const { meetingId } = useParams();
  const navigate = useNavigate();
  const [meeting, setMeeting] = useState(null);
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState([]);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    get(`/api/meetings/${meetingId}`).then(setMeeting).catch((e) => setError(e.message));
  }, [meetingId]);

  async function submit(e) {
    e.preventDefault();
    if (!stars) return setError('Поставьте оценку');
    try {
      await post('/api/reviews', { meetingId, stars, tags, comment });
      setDone(true);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!meeting) return <ErrorBox>{error}</ErrorBox>;
  if (done) {
    return (
      <div className="card col auth-card" style={{ margin: '0 auto' }}>
        <h1>Спасибо за отзыв!</h1>
        <span className="muted">Он поможет другим студентам выбрать партнёра.</span>
        <button className="btn primary" onClick={() => navigate(`/calendar/${meeting.partner.id}`)}>Запланировать ответное занятие</button>
        <Link className="btn" to="/meetings">К моим занятиям</Link>
      </div>
    );
  }

  return (
    <form className="card col auth-card wide" style={{ margin: '0 auto', gap: 16 }} onSubmit={submit}>
      <div className="row"><Avatar name={meeting.partner?.name} /><div><h1>Как прошло занятие?</h1><span className="muted">{meeting.partner?.name} · {meeting.topic || 'без темы'}</span></div></div>
      <ErrorBox>{error}</ErrorBox>
      <Stars value={stars} onChange={setStars} />
      <div className="row wrap" style={{ gap: 6 }}>
        {REVIEW_TAGS.map((t) => (
          <button key={t} type="button" className={`chip btnlike ${tags.includes(t) ? 'on' : ''}`} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>{t}</button>
        ))}
      </div>
      <Field label="Комментарий"><textarea rows={4} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Что понравилось, что можно улучшить" /></Field>
      <button className="btn primary">Отправить отзыв</button>
    </form>
  );
}
