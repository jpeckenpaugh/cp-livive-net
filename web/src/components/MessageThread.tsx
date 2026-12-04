import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { createMessage, listMessages } from '../api';
import type { Message, MessageVisibility, Role } from '../types';
import { formatDate } from '../utils';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { Loading } from './Loading';

const POLL_INTERVAL_MS = 15_000;

interface Props {
  jobId: number;
  role: Role;
}

export function MessageThread({ jobId, role }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [body, setBody] = useState('');
  const [visibility, setVisibility] = useState<MessageVisibility>('shared');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);

  const canInternal = role === 'admin' || role === 'technician';

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      setError(null);
      try {
        const { messages } = await listMessages(jobId);
        setMessages(messages);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [jobId],
  );

  // Initial load + poll every 15s; clear on unmount.
  useEffect(() => {
    void load();
    const id = setInterval(() => void load({ silent: true }), POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [load]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await load({ silent: true });
    setRefreshing(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) return;
    setSending(true);
    setSendError(null);
    try {
      await createMessage(jobId, { body: trimmed, visibility });
      setBody('');
      await load({ silent: true });
    } catch (err) {
      setSendError(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="panel thread">
      <div className="panel__head">
        <h2>Messages</h2>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void load()} />
      ) : messages.length === 0 ? (
        <EmptyState title="No messages yet" hint="Start the conversation below." />
      ) : (
        <ul className="thread__list">
          {messages.map((m) => (
            <li
              key={m.id}
              className={`thread__msg ${
                m.visibility === 'internal' ? 'thread__msg--internal' : ''
              }`}
            >
              <div className="thread__meta">
                <span className="thread__sender">{m.sender_name}</span>
                {m.visibility === 'internal' && (
                  <span className="badge badge--internal">Internal</span>
                )}
                <span className="thread__time">{formatDate(m.created_at)}</span>
              </div>
              <p className="thread__body">{m.body}</p>
            </li>
          ))}
        </ul>
      )}

      <form className="composer" onSubmit={handleSubmit}>
        {canInternal && (
          <div className="composer__visibility" role="group" aria-label="Visibility">
            <label className="chip">
              <input
                type="radio"
                name="visibility"
                value="shared"
                checked={visibility === 'shared'}
                onChange={() => setVisibility('shared')}
              />
              Shared
            </label>
            <label className="chip">
              <input
                type="radio"
                name="visibility"
                value="internal"
                checked={visibility === 'internal'}
                onChange={() => setVisibility('internal')}
              />
              Internal note
            </label>
          </div>
        )}
        <textarea
          className="composer__input"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          placeholder={
            canInternal
              ? 'Write a message or internal note…'
              : 'Write a message…'
          }
        />
        {sendError ? <ErrorState error={sendError} title="Message failed" /> : null}
        <div className="form-actions">
          <button type="submit" className="btn btn--primary" disabled={sending || !body.trim()}>
            {sending ? 'Sending…' : 'Send'}
          </button>
        </div>
      </form>
    </section>
  );
}
