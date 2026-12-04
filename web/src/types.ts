// Shared domain types, mirroring the frozen API contract in docs/PLANNING.md §5.

export type Role = 'admin' | 'technician' | 'customer';
export type JobStatus = 'pending' | 'scheduled' | 'in_progress' | 'completed';
export type MessageVisibility = 'shared' | 'internal';
export type QuoteStatus = 'draft' | 'sent' | 'approved' | 'rejected';
export type InvoiceStatus = 'draft' | 'sent' | 'paid';

export interface User {
  id: number;
  role: Role;
  name: string;
  email: string;
}

export interface Job {
  id: number;
  title: string;
  status: JobStatus;
  address: string;
  customer_id: number;
  customer_name: string;
  technician_id: number | null;
  technician_name: string | null;
  created_at: string;
}

export interface JobFull extends Job {
  description?: string;
}

export interface Message {
  id: number;
  sender_id: number;
  sender_name: string;
  visibility: MessageVisibility;
  body: string;
  created_at: string;
}

export interface LineItem {
  id: number;
  description: string;
  quantity: number;
  unit: string;
  unit_price: number;
}

export interface Quote {
  id: number;
  job_id: number;
  status: QuoteStatus;
  items: LineItem[];
  created_at: string;
}

export interface Invoice {
  id: number;
  job_id: number;
  quote_id: number | null;
  status: InvoiceStatus;
  total_cents: number;
  items: LineItem[];
  created_at: string;
}

export interface JobDetail {
  job: JobFull;
  customer: User;
  technician: User | null;
  messages: Message[];
  quote?: Quote;
  invoice?: Invoice;
}

// ---- Request payloads ----

export interface LoginPayload {
  email: string;
  password: string;
}

export interface CreateJobPayload {
  title: string;
  description: string;
  address: string;
  customer_id: number;
  technician_id?: number | null;
  status?: JobStatus;
}

export type UpdateJobPayload = Partial<CreateJobPayload>;

export interface CreateMessagePayload {
  body: string;
  visibility: MessageVisibility;
}

export interface LineItemInput {
  description: string;
  quantity: number;
  unit: string;
  unit_price: number;
}

export interface CreateQuotePayload {
  items: LineItemInput[];
}

export interface CreateInvoicePayload {
  quote_id?: number | null;
  items: LineItemInput[];
}

export interface UpdateInvoicePayload {
  status: InvoiceStatus;
}
