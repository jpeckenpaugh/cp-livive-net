import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getJob, listUsers, updateJob } from '../api';
import { useAuth } from '../auth';
import { ErrorState } from '../components/ErrorState';
import { InvoicePanel } from '../components/InvoicePanel';
import { Loading } from '../components/Loading';
import { MessageThread } from '../components/MessageThread';
import { QuotePanel } from '../components/QuotePanel';
import { StatusBadge } from '../components/StatusBadge';
import type { JobDetail, JobStatus, User } from '../types';
import { formatDate } from '../utils';

const STATUS_OPTIONS: JobStatus[] = [
  'pending',
  'scheduled',
  'in_progress',
  'completed',
];

export function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const role = user!.role;
  const isAdmin = role === 'admin';
  const jobId = Number(id);

  const [detail, setDetail] = useState<JobDetail | null>(null);
  const [technicians, setTechnicians] = useState<User[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  // Admin edit state
  const [editStatus, setEditStatus] = useState<JobStatus>('pending');
  const [editTechId, setEditTechId] = useState('');
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<unknown>(null);

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      setError(null);
      try {
        const results = await Promise.all([
          getJob(jobId),
          isAdmin ? listUsers('technician') : Promise.resolve({ users: [] as User[] }),
        ]);
        const [jobDetail, techs] = results;
        setDetail(jobDetail);
        setTechnicians(techs.users);
        setEditStatus(jobDetail.job.status);
        setEditTechId(
          jobDetail.job.technician_id != null
            ? String(jobDetail.job.technician_id)
            : '',
        );
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [jobId, isAdmin],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const reloadSilent = useCallback(() => void load({ silent: true }), [load]);

  const handleEditSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setEditBusy(true);
    setEditError(null);
    try {
      await updateJob(jobId, {
        status: editStatus,
        technician_id: editTechId ? Number(editTechId) : null,
      });
      await load({ silent: true });
    } catch (err) {
      setEditError(err);
    } finally {
      setEditBusy(false);
    }
  };

  if (loading) return <Loading label="Loading job…" />;
  if (error) return <ErrorState error={error} onRetry={() => void load()} />;
  if (!detail) return <ErrorState error={new Error('Job not found')} />;

  const { job, customer, technician, quote, invoice } = detail;

  return (
    <div className="page">
      <Link to={`/${role}`} className="back-link">
        ← Back to {role} dashboard
      </Link>

      <header className="job-head panel">
        <div className="job-head__row">
          <h1 className="job-head__title">{job.title}</h1>
          <StatusBadge status={job.status} />
        </div>
        <p className="job-head__address">{job.address}</p>
        {job.description && <p className="job-head__desc">{job.description}</p>}
        <dl className="job-head__facts">
          <div>
            <dt>Customer</dt>
            <dd>{customer.name} ({customer.email})</dd>
          </div>
          <div>
            <dt>Technician</dt>
            <dd>{technician ? `${technician.name} (${technician.email})` : 'Unassigned'}</dd>
          </div>
          <div>
            <dt>Created</dt>
            <dd>{formatDate(job.created_at)}</dd>
          </div>
        </dl>

        {isAdmin && (
          <form className="job-head__edit" onSubmit={handleEditSubmit}>
            <label className="field">
              <span>Status</span>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as JobStatus)}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Technician</span>
              <select
                value={editTechId}
                onChange={(e) => setEditTechId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {technicians.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            {editError ? <ErrorState error={editError} title="Update failed" /> : null}
            <button type="submit" className="btn btn--primary" disabled={editBusy}>
              {editBusy ? 'Saving…' : 'Save'}
            </button>
          </form>
        )}
      </header>

      <MessageThread jobId={jobId} role={role} />

      {role !== 'technician' && (
        <QuotePanel jobId={jobId} quote={quote} role={role} onChanged={reloadSilent} />
      )}

      {role !== 'technician' && (
        <InvoicePanel
          jobId={jobId}
          invoice={invoice}
          quote={quote}
          role={role}
          onChanged={reloadSilent}
        />
      )}
    </div>
  );
}
