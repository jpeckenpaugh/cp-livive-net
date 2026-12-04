import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { ErrorState } from '../components/ErrorState';
import type { Role } from '../types';

interface DemoAccount {
  role: Role;
  label: string;
  email: string;
  password: string;
}

// Frozen demo accounts from docs/PLANNING.md §7.
const DEMO_ACCOUNTS: DemoAccount[] = [
  { role: 'admin', label: 'Admin Owner', email: 'admin@cp.livive.net', password: 'admin123' },
  { role: 'technician', label: 'Tech One', email: 'tech1@cp.livive.net', password: 'tech123' },
  { role: 'technician', label: 'Tech Two', email: 'tech2@cp.livive.net', password: 'tech123' },
  { role: 'customer', label: 'Client One', email: 'client1@cp.livive.net', password: 'client123' },
  { role: 'customer', label: 'Client Two', email: 'client2@cp.livive.net', password: 'client123' },
  { role: 'customer', label: 'Client Three', email: 'client3@cp.livive.net', password: 'client123' },
];

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  if (user) {
    return <Navigate to={`/${user.role}`} replace />;
  }

  const submit = async (targetEmail: string, targetPassword: string) => {
    setBusy(true);
    setError(null);
    try {
      const user = await login(targetEmail, targetPassword);
      navigate(`/${user.role}`, { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submit(email, password);
  };

  const handleDemo = (acct: DemoAccount) => {
    setEmail(acct.email);
    setPassword(acct.password);
    void submit(acct.email, acct.password);
  };

  return (
    <div className="login">
      <div className="login__card">
        <h1 className="login__title">cp.livive.net</h1>
        <p className="login__subtitle">Client Portal &amp; Field Service Manager</p>

        <form className="login__form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              autoComplete="email"
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              autoComplete="current-password"
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {error ? <ErrorState error={error} title="Sign in failed" /> : null}

          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="login__demo">
          <h2>Demo accounts</h2>
          <div className="login__demo-grid">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                className={`btn btn--demo btn--demo-${acct.role}`}
                disabled={busy}
                onClick={() => handleDemo(acct)}
              >
                {acct.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
