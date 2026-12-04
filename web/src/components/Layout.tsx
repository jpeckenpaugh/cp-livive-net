import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';

const ROLE_LABEL: Record<string, string> = {
  admin: 'Admin',
  technician: 'Technician',
  customer: 'Customer',
};

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const homePath = user ? `/${user.role}` : '/login';

  return (
    <div className="shell">
      <header className="topbar">
        <Link to={homePath} className="brand">
          cp.livive.net
        </Link>
        {user && (
          <div className="topbar__user">
            <span className="topbar__name">{user.name}</span>
            <span className="badge badge--role">{ROLE_LABEL[user.role] ?? user.role}</span>
            <button type="button" className="btn btn--link" onClick={handleLogout}>
              Log out
            </button>
          </div>
        )}
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
