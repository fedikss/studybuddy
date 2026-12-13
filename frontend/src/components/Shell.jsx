import { useEffect, useState } from 'react';
import { NavLink, Navigate, Outlet, Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { get } from '../api.js';
import { Avatar } from './ui.jsx';

/** Страницы только для вошедших пользователей. */
export function RequireAuth({ role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page muted">Загрузка…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <Outlet />;
}

export function UserShell() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="topbar">
        <Link to="/search" className="logo"><i>S</i>StudyBuddy</Link>
        <nav className="nav">
          <NavLink to="/search">Поиск партнёров</NavLink>
          <NavLink to="/meetings">Мои занятия</NavLink>
          <NavLink to="/profile">Профиль</NavLink>
        </nav>
        <div className="row right">
          <Avatar name={user.name} />
          <span>{user.name}</span>
          <button className="btn sm" onClick={logout}>Выйти</button>
        </div>
      </header>
      <main className="page"><Outlet /></main>
    </>
  );
}

export function AdminShell() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(0);
  useEffect(() => {
    get('/api/admin/stats').then((s) => setOpen(s.openReports)).catch(() => {});
  }, []);
  return (
    <div className="admin">
      <aside className="sidebar">
        <div className="logo"><i>S</i>StudyBuddy</div>
        <NavLink to="/admin" end>Дашборд</NavLink>
        <NavLink to="/admin/users">Пользователи</NavLink>
        <NavLink to="/admin/moderation">Модерация {open > 0 && <span className="badge">{open}</span>}</NavLink>
        <div style={{ marginTop: 'auto', padding: 10 }} className="col">
          <span className="small" style={{ color: '#c4c9d4' }}>{user.name}</span>
          <button className="btn sm" onClick={logout}>Выйти</button>
        </div>
      </aside>
      <main className="admin-main"><Outlet /></main>
    </div>
  );
}
