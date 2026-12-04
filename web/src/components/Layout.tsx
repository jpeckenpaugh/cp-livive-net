import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';

const ROLE_LABEL: Record<string, string> = {
  admin: 'Admin',
  technician: 'Technician',
  customer: 'Customer',
};

// Link to the latest CI build report (published to GitHub Pages under /latest/).
// Override via the VITE_REPORT_URL build-time env var (see web/.env.example).
const REPORT_URL =
  import.meta.env.VITE_REPORT_URL ??
  'https://lok.livive.net/cp-livive-net/latest/';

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
            {user.role === 'admin' && (
              <a
                href={REPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--link"
              >
                Build report
              </a>
            )}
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
