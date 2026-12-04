import { useState, type FormEvent } from 'react';
import { ApiError, createJob } from '../api';
import type { Job, JobStatus, User } from '../types';
import { ErrorState } from './ErrorState';

const STATUS_OPTIONS: JobStatus[] = [
  'pending',
  'scheduled',
  'in_progress',
  'completed',
];

interface Props {
  customers: User[];
  technicians: User[];
  onCreate: (job: Job) => void;
}

export function NewJobForm({ customers, technicians, onCreate }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [technicianId, setTechnicianId] = useState('');
  const [status, setStatus] = useState<JobStatus>('pending');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { job } = await createJob({
        title,
        description,
        address,
        customer_id: Number(customerId),
        technician_id: technicianId ? Number(technicianId) : null,
        status,
      });
      onCreate(job);
      setTitle('');
      setDescription('');
      setAddress('');
      setCustomerId('');
      setTechnicianId('');
      setStatus('pending');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel new-job" onSubmit={handleSubmit}>
      <h2>New Job</h2>
      <div className="grid">
        <label className="field">
          <span>Title</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Living Room & Hallway Carpet Install"
          />
        </label>
        <label className="field">
          <span>Address</span>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
            placeholder="123 Main St, Springfield"
          />
        </label>
        <label className="field">
          <span>Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Scope of work…"
          />
        </label>
        <label className="field">
          <span>Customer</span>
          <select
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            required
          >
            <option value="" disabled>
              Select customer…
            </option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.email})
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Technician</span>
          <select
            value={technicianId}
            onChange={(e) => setTechnicianId(e.target.value)}
          >
            <option value="">Unassigned</option>
            {technicians.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.email})
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Status</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as JobStatus)}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s.replace('_', ' ')}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? <ErrorState error={error} /> : null}

      <div className="form-actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? 'Creating…' : 'Create job'}
        </button>
      </div>
      {error instanceof ApiError && error.status === 401 && (
        <p className="hint">Only admins can create jobs.</p>
      )}
    </form>
  );
}
