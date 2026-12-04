import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth';
import { Layout } from './components/Layout';
import { Loading } from './components/Loading';
import { AdminDashboard } from './pages/AdminDashboard';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { JobDetailPage } from './pages/JobDetailPage';
import { LoginPage } from './pages/LoginPage';
import { TechDashboard } from './pages/TechDashboard';
import type { ReactNode } from 'react';
import type { Role } from './types';

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading label="Checking session…" />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { user } = useAuth();
  if (user && user.role !== role) {
    return <Navigate to={`/${user.role}`} replace />;
  }
  return <>{children}</>;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <Loading label="Loading…" />;
  return <Navigate to={user ? `/${user.role}` : '/login'} replace />;
}

function NotFound() {
  return (
    <div className="page">
      <div className="state state--empty">
        <strong>Page not found</strong>
        <p>The page you requested does not exist.</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
          <Route path="/" element={<HomeRedirect />} />
          <Route
            path="/admin"
            element={
              <RequireRole role="admin">
                <AdminDashboard />
              </RequireRole>
            }
          />
          <Route
            path="/admin/jobs/:id"
            element={
              <RequireRole role="admin">
                <JobDetailPage />
              </RequireRole>
            }
          />
          <Route
            path="/technician"
            element={
              <RequireRole role="technician">
                <TechDashboard />
              </RequireRole>
            }
          />
          <Route
            path="/technician/jobs/:id"
            element={
              <RequireRole role="technician">
                <JobDetailPage />
              </RequireRole>
            }
          />
          <Route
            path="/customer"
            element={
              <RequireRole role="customer">
                <CustomerDashboard />
              </RequireRole>
            }
          />
          <Route
            path="/customer/jobs/:id"
            element={
              <RequireRole role="customer">
                <JobDetailPage />
              </RequireRole>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
