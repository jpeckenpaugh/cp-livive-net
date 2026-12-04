import { useState, type FormEvent } from 'react';
import { createInvoice, updateInvoice } from '../api';
import type { Invoice, InvoiceStatus, LineItemInput, Quote, Role } from '../types';
import { formatMoney, formatUnitPrice } from '../utils';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { LineItemsEditor } from './LineItemsEditor';
import { StatusBadge } from './StatusBadge';

const INVOICE_STATUSES: InvoiceStatus[] = ['draft', 'sent', 'paid'];

interface Props {
  jobId: number;
  invoice?: Invoice;
  quote?: Quote;
  role: Role;
  onChanged: () => void;
}

export function InvoicePanel({ jobId, invoice, quote, role, onChanged }: Props) {
  const isAdmin = role === 'admin';

  const [showForm, setShowForm] = useState(false);
  const [items, setItems] = useState<LineItemInput[]>([]);
  const [linkQuote, setLinkQuote] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const [statusBusy, setStatusBusy] = useState(false);
  const [statusError, setStatusError] = useState<unknown>(null);

  const startForm = () => {
    // Pre-fill from the linked quote when available, otherwise start empty.
    if (quote && quote.items.length > 0) {
      setItems(
        quote.items.map((i) => ({
          description: i.description,
          quantity: i.quantity,
          unit: i.unit,
          unit_price: i.unit_price / 100,
        })),
      );
      setLinkQuote(true);
    } else {
      setItems([]);
      setLinkQuote(false);
    }
    setShowForm(true);
  };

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
      await createInvoice(jobId, {
        quote_id: linkQuote && quote ? quote.id : null,
        items: valid,
      });
      setShowForm(false);
      setItems([]);
      setLinkQuote(false);
      onChanged();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleStatus = async (status: InvoiceStatus) => {
    if (!invoice) return;
    setStatusBusy(true);
    setStatusError(null);
    try {
      await updateInvoice(invoice.id, { status });
      onChanged();
    } catch (err) {
      setStatusError(err);
    } finally {
      setStatusBusy(false);
    }
  };

  if (!invoice && !isAdmin) {
    return (
      <section className="panel">
        <h2>Invoice</h2>
        <EmptyState title="No invoice yet" hint="Your invoice will appear here once issued." />
      </section>
    );
  }

  return (
    <section className="panel invoice">
      <div className="panel__head">
        <h2>Invoice</h2>
        {invoice && <StatusBadge status={invoice.status} />}
      </div>

      {invoice && (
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
              {invoice.items.map((item) => (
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
                <th className="num">{formatMoney(invoice.total_cents)}</th>
              </tr>
            </tfoot>
          </table>

          {isAdmin && (
            <div className="invoice__status">
              <span className="invoice__status-label">Status:</span>
              {statusError ? (
                <ErrorState error={statusError} title="Could not update invoice" />
              ) : null}
              <div className="form-actions">
                {INVOICE_STATUSES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`btn ${invoice.status === s ? 'btn--primary' : 'btn--ghost'}`}
                    disabled={statusBusy}
                    onClick={() => handleStatus(s)}
                  >
                    {s.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {isAdmin && !invoice && !showForm && (
        <div className="form-actions">
          <button type="button" className="btn btn--primary" onClick={startForm}>
            Create invoice
          </button>
        </div>
      )}

      {isAdmin && !invoice && showForm && (
        <form className="invoice__form" onSubmit={handleCreate}>
          {quote && (
            <label className="field field--inline">
              <input
                type="checkbox"
                checked={linkQuote}
                onChange={(e) => setLinkQuote(e.target.checked)}
              />
              <span>Link to quote and use its line items</span>
            </label>
          )}
          <LineItemsEditor items={items} onChange={setItems} />
          {error ? <ErrorState error={error} /> : null}
          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? 'Creating…' : 'Create invoice'}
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
