import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { post } from '../api.js';
import { ErrorBox, Field, SkillPicker, SUBJECTS } from '../components/ui.jsx';
import { DAYS, FORMATS, GOALS, slotKey, validateAccount } from '../lib.js';

const HOURS = [9, 11, 13, 15, 17, 19];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [account, setAccount] = useState({ name: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [profile, setProfile] = useState({ teach: [], learn: [], goal: 'exam', formats: ['video'], slots: [] });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function next(e) {
    e.preventDefault();
    const errors = validateAccount(account);
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    setBusy(true);
    setError('');
    try {
      await post('/api/auth/register', { ...account, step: 1 });
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function finish(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register({ ...account, ...profile });
      navigate('/search', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const toggle = (key, value) =>
    setProfile((p) => ({ ...p, [key]: p[key].includes(value) ? p[key].filter((x) => x !== value) : [...p[key], value] }));

  return (
    <div className="auth-wrap">
      <div className={`card auth-card col ${step === 2 ? 'wide' : ''}`} style={{ gap: 16 }}>
        <div className="logo"><i>S</i>StudyBuddy</div>
        <div className="steps"><span className="on" /><span className={step === 2 ? 'on' : ''} /></div>
        <ErrorBox>{error}</ErrorBox>

        {step === 1 ? (
          <form className="col" onSubmit={next} noValidate>
            <div><h1>Регистрация</h1><span className="muted">Шаг 1 из 2 · Аккаунт</span></div>
            <Field label="Имя и фамилия" error={fieldErrors.name}>
              <input value={account.name} onChange={(e) => setAccount({ ...account, name: e.target.value })} />
            </Field>
            <Field label="E-mail" error={fieldErrors.email}>
              <input type="email" value={account.email} onChange={(e) => setAccount({ ...account, email: e.target.value })} />
            </Field>
            <Field label="Пароль" error={fieldErrors.password}>
              <input type="password" autoComplete="new-password" value={account.password} onChange={(e) => setAccount({ ...account, password: e.target.value })} />
            </Field>
            <button className="btn primary block" disabled={busy}>Далее</button>
            <div className="muted small" style={{ textAlign: 'center' }}>Уже есть аккаунт? <Link to="/login">Войти</Link></div>
          </form>
        ) : (
          <form className="col" onSubmit={finish}>
            <div><h1>Ваши предметы</h1><span className="muted">Шаг 2 из 2 · Чему учите и что хотите изучить</span></div>
            <SkillPicker label="Могу научить" items={profile.teach} onChange={(teach) => setProfile({ ...profile, teach })} suggestions={SUBJECTS} />
            <SkillPicker label="Хочу изучить" items={profile.learn} onChange={(learn) => setProfile({ ...profile, learn })} suggestions={SUBJECTS} />
            <Field label="Цель обучения">
              <select value={profile.goal} onChange={(e) => setProfile({ ...profile, goal: e.target.value })}>
                {Object.entries(GOALS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <div className="col" style={{ gap: 6 }}>
              <strong>Формат занятий</strong>
              <div className="row">
                {Object.entries(FORMATS).map(([k, v]) => (
                  <button key={k} type="button" className={`chip btnlike ${profile.formats.includes(k) ? 'on' : ''}`} onClick={() => toggle('formats', k)}>{v}</button>
                ))}
              </div>
            </div>
            <div className="col" style={{ gap: 6 }}>
              <strong>Удобное время (блоки по 2 часа)</strong>
              <div className="row wrap" style={{ gap: 6 }}>
                {Object.keys(DAYS).flatMap((d) => HOURS.map((h) => ({ d, h, key: slotKey(d, h) }))).filter(({ h }) => h === 11 || h === 17 || h === 19).map(({ d, h, key }) => (
                  <button key={key} type="button" className={`chip btnlike ${profile.slots.includes(key) ? 'on' : ''}`} onClick={() => toggle('slots', key)}>
                    {DAYS[d]} {h}:00
                  </button>
                ))}
              </div>
            </div>
            <div className="row">
              <button type="button" className="btn" onClick={() => setStep(1)}>Назад</button>
              <button className="btn primary right" disabled={busy}>{busy ? 'Создаём…' : 'Завершить регистрацию'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
