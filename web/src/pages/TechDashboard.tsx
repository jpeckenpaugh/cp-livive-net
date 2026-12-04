import { useCallback, useEffect, useState } from 'react';
import { listJobs } from '../api';
import { ErrorState } from '../components/ErrorState';
import { JobList } from '../components/JobList';
import { Loading } from '../components/Loading';
import type { Job } from '../types';

export function TechDashboard() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { jobs } = await listJobs();
      setJobs(jobs);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="page">
      <h1 className="page__title">Technician dashboard</h1>
      <section className="panel">
        <h2>My assigned jobs</h2>
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState error={error} onRetry={() => void load()} />
        ) : (
          <JobList jobs={jobs} role="technician" />
        )}
      </section>
    </div>
  );
}
