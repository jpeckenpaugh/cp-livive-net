// Thin fetch wrapper against the frozen API contract (docs/PLANNING.md §5).
//
// Conventions enforced here:
//   * base URL `/api` (same-origin; nginx proxies /api/* → backend).
//   * JSON request/response bodies.
//   * `credentials: 'include'` on every request (HttpOnly session cookie `sid`).
//   * `X-Requested-With: XMLHttpRequest` header on every non-GET request (CSRF guard).
//   * Error envelope `{ error: { code, message } }` is parsed into a thrown `ApiError`.

import type {
  CreateInvoicePayload,
  CreateJobPayload,
  CreateMessagePayload,
  CreateQuotePayload,
  Job,
  JobDetail,
  JobFull,
  Invoice,
  LoginPayload,
  Message,
  Quote,
  Role,
  UpdateInvoicePayload,
  UpdateJobPayload,
  User,
} from './types';

const BASE_URL = '/api';

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const isNonGet = method !== 'GET' && method !== 'HEAD';

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.body != null) {
    headers['Content-Type'] = 'application/json';
  }
  if (isNonGet) {
    headers['X-Requested-With'] = 'XMLHttpRequest';
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      method,
      headers,
      credentials: 'include',
    });
  } catch (err) {
    // Network / CORS failure — surface as a generic ApiError.
    throw new ApiError(
      'network_error',
      err instanceof Error ? err.message : 'Network error',
      0,
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  // Prefer JSON; fall back to plain text so a non-JSON body still yields a message.
  let data: unknown = null;
  const contentType = res.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    const text = await res.text();
    data = text ? { message: text } : null;
  }

  if (!res.ok) {
    const envelope = data as { error?: { code?: string; message?: string } } | null;
    const code = envelope?.error?.code ?? 'request_failed';
    const message =
      envelope?.error?.message ?? `Request failed with status ${res.status}`;
    throw new ApiError(code, message, res.status);
  }

  return data as T;
}

// ---- Auth ----

export function login(payload: LoginPayload): Promise<{ user: User }> {
  return request<{ user: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logout(): Promise<void> {
  return request<void>('/auth/logout', { method: 'POST' });
}

export function getMe(): Promise<{ user: User }> {
  return request<{ user: User }>('/auth/me');
}

// ---- Users (admin only) ----

export function listUsers(role?: Role): Promise<{ users: User[] }> {
  const qs = role ? `?role=${encodeURIComponent(role)}` : '';
  return request<{ users: User[] }>(`/users${qs}`);
}

// ---- Jobs ----

export function listJobs(): Promise<{ jobs: Job[] }> {
  return request<{ jobs: Job[] }>('/jobs');
}

export function getJob(id: number | string): Promise<JobDetail> {
  return request<JobDetail>(`/jobs/${id}`);
}

export function createJob(payload: CreateJobPayload): Promise<{ job: JobFull }> {
  return request<{ job: JobFull }>('/jobs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateJob(
  id: number | string,
  payload: UpdateJobPayload,
): Promise<{ job: JobFull }> {
  return request<{ job: JobFull }>(`/jobs/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// ---- Messages ----

export function listMessages(
  jobId: number | string,
): Promise<{ messages: Message[] }> {
  return request<{ messages: Message[] }>(`/jobs/${jobId}/messages`);
}

export function createMessage(
  jobId: number | string,
  payload: CreateMessagePayload,
): Promise<{ message: Message }> {
  return request<{ message: Message }>(`/jobs/${jobId}/messages`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// ---- Quotes ----

export function getQuote(jobId: number | string): Promise<{ quote: Quote }> {
  return request<{ quote: Quote }>(`/jobs/${jobId}/quote`);
}

export function createQuote(
  jobId: number | string,
  payload: CreateQuotePayload,
): Promise<{ quote: Quote }> {
  return request<{ quote: Quote }>(`/jobs/${jobId}/quotes`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function approveQuote(quoteId: number | string): Promise<void> {
  return request<void>(`/quotes/${quoteId}/approve`, { method: 'POST' });
}

export function rejectQuote(quoteId: number | string): Promise<void> {
  return request<void>(`/quotes/${quoteId}/reject`, { method: 'POST' });
}

// ---- Invoices ----

export function getInvoice(
  jobId: number | string,
): Promise<{ invoice: Invoice }> {
  return request<{ invoice: Invoice }>(`/jobs/${jobId}/invoice`);
}

export function createInvoice(
  jobId: number | string,
  payload: CreateInvoicePayload,
): Promise<{ invoice: Invoice }> {
  return request<{ invoice: Invoice }>(`/jobs/${jobId}/invoices`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateInvoice(
  invoiceId: number | string,
  payload: UpdateInvoicePayload,
): Promise<{ invoice: Invoice }> {
  return request<{ invoice: Invoice }>(`/invoices/${invoiceId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
