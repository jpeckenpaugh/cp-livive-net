import { useState, type FormEvent } from 'react';
import {
  approveQuote,
  createQuote,
  createMessage,
  rejectQuote,
} from '../api';
import type { LineItemInput, Quote, Role } from '../types';
import { formatUnitPrice } from '../utils';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { LineItemsEditor } from './LineItemsEditor';
import { StatusBadge } from './StatusBadge';

interface Props {
  jobId: number;
  quote?: Quote;
  role: Role;
  onChanged: () => void;
}

function quoteTotal(items: { quantity: number; unit_price: number }[]): number {
  return items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);
}

export function QuotePanel({ jobId, quote, role, onChanged }: Props) {
  const isAdmin = role === 'admin';
  const isCustomer = role === 'customer';

  // Admin: create form
  const [showForm, setShowForm] = useState(false);
  const [items, setItems] = useState<LineItemInput[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  // Customer: approve/reject
  const [comment, setComment] = useState('');
  const [actionBusy, setActionBusy] = useState<'approve' | 'reject' | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const valid = items
      .filter((i) => i.description.trim())
      .map((i) => ({
        description: i.description.trim(),
        quantity: i.quantity,
        unit: i.unit,
        unit_price: Math.round(i.unit_price * 100),
      }));
    if (valid.length === 0) {
      setError(new Error('Add at least one line item.'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await createQuote(jobId, { items: valid });
      setShowForm(false);
      setItems([]);
      onChanged();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  // Approve/reject, optionally posting the comment as a shared message.
  const handleDecision = async (decision: 'approve' | 'reject') => {
    setActionBusy(decision);
    setActionError(null);
    try {
      if (!quote) return;
      if (decision === 'approve') {
        await approveQuote(quote.id);
      } else {
        await rejectQuote(quote.id);
      }
      const trimmed = comment.trim();
      if (trimmed) {
        await createMessage(jobId, { body: trimmed, visibility: 'shared' });
      }
      setComment('');
      onChanged();
    } catch (err) {
      setActionError(err);
    } finally {
      setActionBusy(null);
    }
  };

  if (!quote && !isAdmin) {
    return (
      <section className="panel">
        <h2>Quote</h2>
        <EmptyState title="No quote yet" hint="Your quote will appear here once sent." />
      </section>
    );
  }

  return (
    <section className="panel quote">
      <div className="panel__head">
        <h2>Quote</h2>
        {quote && <StatusBadge status={quote.status} />}
      </div>

      {quote && (
        <>
          <table className="line-table">
            <thead>
              <tr>
                <th>Description</th>
                <th>Qty</th>
                <th>Unit</th>
                <th className="num">Unit price</th>
                <th className="num">Amount</th>
              </tr>
            </thead>
            <tbody>
              {quote.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.description}</td>
                  <td>{item.quantity}</td>
                  <td>{item.unit}</td>
                  <td className="num">{formatUnitPrice(item.unit_price)}</td>
                  <td className="num">
                    {formatUnitPrice(item.quantity * item.unit_price)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th colSpan={4}>Total</th>
                <th className="num">{formatUnitPrice(quoteTotal(quote.items))}</th>
              </tr>
            </tfoot>
          </table>

          {isCustomer && (quote.status === 'draft' || quote.status === 'sent') && (
            <div className="quote__decision">
              <label className="field">
                <span>Comment (optional)</span>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={2}
                  placeholder="Add a note with your decision…"
                />
              </label>
              {actionError ? (
                <ErrorState error={actionError} title="Could not update quote" />
              ) : null}
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={actionBusy !== null}
                  onClick={() => handleDecision('approve')}
                >
                  {actionBusy === 'approve' ? 'Approving…' : 'Approve'}
                </button>
                <button
                  type="button"
                  className="btn btn--danger"
                  disabled={actionBusy !== null}
                  onClick={() => handleDecision('reject')}
                >
                  {actionBusy === 'reject' ? 'Rejecting…' : 'Reject'}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {isAdmin && !quote && !showForm && (
        <div className="form-actions">
          <button type="button" className="btn btn--primary" onClick={() => setShowForm(true)}>
            Create quote
          </button>
        </div>
      )}

      {isAdmin && !quote && showForm && (
        <form className="quote__form" onSubmit={handleCreate}>
          <LineItemsEditor items={items} onChange={setItems} />
          {error ? <ErrorState error={error} /> : null}
          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? 'Creating…' : 'Create quote'}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setShowForm(false)}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
