import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { ErrorBox, Field } from '../components/ui.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === 'admin' ? '/admin' : '/search', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <form className="card auth-card col" onSubmit={submit} style={{ gap: 16 }}>
        <div className="logo"><i>S</i>StudyBuddy</div>
        <div>
          <h1>Вход</h1>
          <span className="muted">Платформа взаимного обучения студентов</span>
        </div>
        <ErrorBox>{error}</ErrorBox>
        <Field label="E-mail">
          <input type="email" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        </Field>
        <Field label="Пароль">
          <input type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        </Field>
        <button className="btn primary block" disabled={busy}>{busy ? 'Входим…' : 'Войти'}</button>
        <div className="muted small" style={{ textAlign: 'center' }}>
          Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
        </div>
        <div className="small muted" style={{ borderTop: '1px solid var(--card-line)', paddingTop: 12 }}>
          Демо: <code>alina@edu.hse.ru</code> / <code>studybuddy1</code>, администратор — <code>admin@studybuddy.ru</code> / <code>admin12345</code>
        </div>
      </form>
    </div>
  );
}
