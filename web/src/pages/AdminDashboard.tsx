import { useCallback, useEffect, useState } from 'react';
import { listJobs, listUsers } from '../api';
import { ErrorState } from '../components/ErrorState';
import { JobList } from '../components/JobList';
import { Loading } from '../components/Loading';
import { NewJobForm } from '../components/NewJobForm';
import type { Job, User } from '../types';

export function AdminDashboard() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [customers, setCustomers] = useState<User[]>([]);
  const [technicians, setTechnicians] = useState<User[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [jobsRes, customerRes, techRes] = await Promise.all([
        listJobs(),
        listUsers('customer'),
        listUsers('technician'),
      ]);
      setJobs(jobsRes.jobs);
      setCustomers(customerRes.users);
      setTechnicians(techRes.users);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreated = useCallback((job: Job) => {
    setJobs((prev) => [job, ...prev]);
  }, []);

  return (
    <div className="page">
      <h1 className="page__title">Admin dashboard</h1>

      <NewJobForm
        customers={customers}
        technicians={technicians}
        onCreate={handleCreated}
      />

      <section className="panel">
        <h2>All jobs</h2>
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState error={error} onRetry={() => void load()} />
        ) : (
          <JobList jobs={jobs} role="admin" />
        )}
      </section>
    </div>
  );
}
