import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { get, post } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Avatar, ErrorBox } from '../components/ui.jsx';
import { formatTimeRange, formatTimer } from '../lib.js';

export default function Room() {
  const { meetingId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [meeting, setMeeting] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('chat');
  const [seconds, setSeconds] = useState(0);
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [camState, setCamState] = useState('pending');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    get(`/api/meetings/${meetingId}`).then(setMeeting).catch((e) => setError(e.message));
  }, [meetingId]);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // Локальное превью с камеры. Видеосвязь между участниками (WebRTC/Twilio) вынесена за рамки MVP.
  useEffect(() => {
    let cancelled = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamState('unavailable');
      return undefined;
    }
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((stream) => {
        if (cancelled) return stream.getTracks().forEach((t) => t.stop());
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setCamState('on');
      })
      .catch(() => !cancelled && setCamState('denied'));
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const toggle = (kind, value, setter) => {
    setter(!value);
    streamRef.current?.[kind === 'video' ? 'getVideoTracks' : 'getAudioTracks']().forEach((t) => (t.enabled = value ? false : true));
  };

  if (!meeting) return <ErrorBox>{error}</ErrorBox>;
  const partner = meeting.partner;

  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="row">
        <div><h1>{meeting.topic || 'Занятие'}</h1><span className="muted">с {partner?.name} · {formatTimeRange(meeting.start, meeting.end)}</span></div>
      </div>
      <div className="room">
        <div className="stage">
          <div className="peer">
            <div className="col" style={{ alignItems: 'center', color: '#fff' }}>
              <Avatar name={partner?.name} size="lg" />
              <strong>{partner?.name}</strong>
              <span className="small" style={{ opacity: 0.7 }}>Видео партнёра появится после подключения</span>
            </div>
          </div>
          <div className="timer">● {formatTimer(seconds)}</div>
          <div className="self">
            {camState === 'on' && cam ? <video ref={videoRef} autoPlay muted playsInline /> : <span>{camState === 'denied' ? 'Нет доступа к камере' : camState === 'unavailable' ? 'Камера недоступна' : 'Камера выключена'}</span>}
            {camState === 'on' && !cam && <span>Камера выключена</span>}
          </div>
          <div className="toolbar">
            <button className={mic ? '' : 'off'} onClick={() => toggle('audio', mic, setMic)}>{mic ? 'Микрофон' : 'Микрофон выкл.'}</button>
            <button className={cam ? '' : 'off'} onClick={() => toggle('video', cam, setCam)}>{cam ? 'Камера' : 'Камера выкл.'}</button>
            <button className="leave" onClick={() => navigate(`/review/${meeting.id}`)}>Завершить</button>
          </div>
        </div>

        <aside className="side">
          <div className="tabs">
            <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}>Чат</button>
            <button className={tab === 'board' ? 'on' : ''} onClick={() => setTab('board')}>Доска</button>
          </div>
          {tab === 'chat' ? <Chat meetingId={meeting.id} me={user.id} /> : <Whiteboard />}
        </aside>
      </div>
    </div>
  );
}

function Chat({ meetingId, me }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const lastSeq = useRef(0);
  const endRef = useRef(null);

  useEffect(() => {
    let alive = true;
    const poll = () =>
      get(`/api/meetings/${meetingId}/messages?after=${lastSeq.current}`)
        .then((d) => {
          if (!alive || d.messages.length === 0) return;
          lastSeq.current = d.messages[d.messages.length - 1].seq;
          setMessages((prev) => [...prev, ...d.messages]);
        })
        .catch(() => {});
    poll();
    const timer = setInterval(poll, 2000);
    return () => { alive = false; clearInterval(timer); };
  }, [meetingId]);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages]);

  async function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      const msg = await post(`/api/meetings/${meetingId}/messages`, { text });
      lastSeq.current = Math.max(lastSeq.current, msg.seq);
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      setText('');
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="msgs">
        {messages.length === 0 && <span className="muted small">Сообщений пока нет</span>}
        {messages.map((m) => <div key={m.id} className={`msg ${m.authorId === me ? 'mine' : ''}`}>{m.text}</div>)}
        <div ref={endRef} />
      </div>
      <ErrorBox>{error}</ErrorBox>
      <form className="compose" onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Сообщение…" />
        <button className="btn primary">→</button>
      </form>
    </>
  );
}

/** Простая локальная доска для рисования (не синхронизируется между участниками). */
function Whiteboard() {
  const canvas = useRef(null);
  const drawing = useRef(false);

  const pos = (e) => {
    const r = canvas.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * canvas.current.width, y: ((e.clientY - r.top) / r.height) * canvas.current.height };
  };
  const down = (e) => {
    drawing.current = true;
    const ctx = canvas.current.getContext('2d');
    const p = pos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  const move = (e) => {
    if (!drawing.current) return;
    const ctx = canvas.current.getContext('2d');
    const p = pos(e);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1f2430';
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const clear = () => canvas.current.getContext('2d').clearRect(0, 0, canvas.current.width, canvas.current.height);

  return (
    <>
      <canvas ref={canvas} className="board" width={640} height={900} onPointerDown={down} onPointerMove={move} onPointerUp={() => (drawing.current = false)} onPointerLeave={() => (drawing.current = false)} />
      <div className="compose"><button className="btn sm" onClick={clear}>Очистить доску</button></div>
    </>
  );
}
