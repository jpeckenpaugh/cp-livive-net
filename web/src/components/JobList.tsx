import { Link } from 'react-router-dom';
import type { Job, Role } from '../types';
import { formatDate } from '../utils';
import { EmptyState } from './EmptyState';
import { StatusBadge } from './StatusBadge';

export function JobList({ jobs, role }: { jobs: Job[]; role: Role }) {
  if (jobs.length === 0) {
    return (
      <EmptyState
        title="No jobs yet"
        hint={
          role === 'admin'
            ? 'Create your first job with the form.'
            : role === 'technician'
              ? 'No jobs are assigned to you.'
              : 'No jobs have been created for you yet.'
        }
      />
    );
  }

  return (
    <ul className="job-list">
      {jobs.map((job) => (
        <li key={job.id}>
          <Link to={`/${role}/jobs/${job.id}`} className="job-card">
            <div className="job-card__main">
              <span className="job-card__title">{job.title}</span>
              <span className="job-card__address">{job.address}</span>
            </div>
            <div className="job-card__meta">
              <StatusBadge status={job.status} />
              <span className="job-card__people">
                {job.customer_name}
                {job.technician_name ? ` · ${job.technician_name}` : ' · unassigned'}
              </span>
            </div>
            <span className="job-card__date">{formatDate(job.created_at)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
