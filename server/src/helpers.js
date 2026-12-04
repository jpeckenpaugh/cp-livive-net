import { db } from './db.js';

export function nowISO() {
  return new Date().toISOString();
}

export function httpError(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  err.expose = true;
  return err;
}

export function parseId(value) {
  if (value == null) return null;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function toPublicUser(row) {
  if (!row) return null;
  return { id: row.id, role: row.role, name: row.name, email: row.email };
}

// Returns the job if the user is allowed to access it, otherwise null.
// Admin: any job. Technician: assigned jobs only. Customer: own jobs only.
export function getJobForUser(jobId, user) {
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!job) return null;
  if (user.role === 'admin') return job;
  if (user.role === 'technician') return job.technician_id === user.id ? job : null;
  return job.customer_id === user.id ? job : null;
}

export function validateLineItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw httpError(400, 'validation_error', 'items must be a non-empty array');
  }
  return items.map((it, i) => {
    if (!it || typeof it !== 'object') {
      throw httpError(400, 'validation_error', `items[${i}] must be an object`);
    }
    const { description, quantity, unit, unit_price } = it;
    if (typeof description !== 'string' || !description.trim()) {
      throw httpError(400, 'validation_error', `items[${i}].description is required`);
    }
    if (typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity <= 0) {
      throw httpError(400, 'validation_error', `items[${i}].quantity must be a positive number`);
    }
    if (typeof unit !== 'string' || !unit.trim()) {
      throw httpError(400, 'validation_error', `items[${i}].unit is required`);
    }
    if (!Number.isInteger(unit_price) || unit_price < 0) {
      throw httpError(400, 'validation_error', `items[${i}].unit_price must be a non-negative integer (cents)`);
    }
    return { description: description.trim(), quantity, unit: unit.trim(), unit_price };
  });
}

export function computeTotalCents(items) {
  return items.reduce((sum, it) => sum + Math.round(it.quantity * it.unit_price), 0);
}

export function quoteShape(quote) {
  const items = db
    .prepare('SELECT id, description, quantity, unit, unit_price FROM line_items WHERE quote_id = ? ORDER BY id')
    .all(quote.id);
  return {
    id: quote.id,
    job_id: quote.job_id,
    status: quote.status,
    items,
    created_at: quote.created_at,
  };
}

export function invoiceShape(invoice) {
  const items = db
    .prepare('SELECT id, description, quantity, unit, unit_price FROM line_items WHERE invoice_id = ? ORDER BY id')
    .all(invoice.id);
  const out = {
    id: invoice.id,
    job_id: invoice.job_id,
    status: invoice.status,
    total_cents: invoice.total_cents,
    items,
  };
  // quote_id is optional in the contract; include only when present.
  if (invoice.quote_id != null) out.quote_id = invoice.quote_id;
  out.created_at = invoice.created_at;
  return out;
}
