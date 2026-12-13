import { useEffect, useState, useCallback } from 'react';
import { get, patch, qs } from '../../api.js';
import { ErrorBox, StatusTag } from '../../components/ui.jsx';
import { USER_STATUS, formatDate } from '../../lib.js';

export default function Users() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    get(`/api/admin/users${qs({ q, status })}`).then((d) => setUsers(d.users)).catch((e) => setError(e.message));
  }, [q, status]);
  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  async function setUserStatus(id, next) {
    setError('');
    try { await patch(`/api/admin/users/${id}`, { status: next }); load(); } catch (e) { setError(e.message); }
  }

  return (
    <div className="col" style={{ gap: 20 }}>
      <div><h1>Пользователи</h1><span className="muted">Просмотр и управление аккаунтами</span></div>
      <div className="row">
        <input placeholder="Поиск по имени или e-mail" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 320 }} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 240 }}>
          <option value="">Все статусы</option>
          {Object.entries(USER_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <ErrorBox>{error}</ErrorBox>
      <div className="card" style={{ padding: 8 }}>
        <table>
          <thead><tr><th>Имя</th><th>E-mail</th><th>Рейтинг</th><th>Регистрация</th><th>Статус</th><th /></tr></thead>
          <tbody>
            {users?.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.name}</strong></td><td className="muted">{u.email}</td><td>{u.rating || '—'}</td><td>{formatDate(u.createdAt)}</td>
                <td><StatusTag status={u.status} /></td>
                <td style={{ textAlign: 'right' }}>
                  {u.status === 'pending' && <button className="btn sm" onClick={() => setUserStatus(u.id, 'active')}>Подтвердить</button>}{' '}
                  {u.status !== 'blocked' ? <button className="btn sm" onClick={() => setUserStatus(u.id, 'blocked')}>Заблокировать</button> : <button className="btn sm" onClick={() => setUserStatus(u.id, 'active')}>Разблокировать</button>}
                </td>
              </tr>
            ))}
            {users?.length === 0 && <tr><td colSpan="6" className="muted">Никого не найдено</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
