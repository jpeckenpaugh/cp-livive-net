import express from 'express';
import { initDb } from './db.js';
import { seed } from './seed.js';

import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import usersRouter from './routes/users.js';
import jobsRouter from './routes/jobs.js';
import messagesRouter from './routes/messages.js';
import { jobQuotesRouter, quoteActionRouter } from './routes/quotes.js';
import { jobInvoicesRouter, invoiceRouter } from './routes/invoices.js';

initDb();
seed();

const app = express();
app.disable('x-powered-by');
app.use(express.json());

app.use('/health', healthRouter);
app.use('/auth', authRouter);
app.use('/users', usersRouter);
app.use('/jobs', jobsRouter);
app.use('/jobs', messagesRouter);
app.use('/jobs', jobQuotesRouter);
app.use('/jobs', jobInvoicesRouter);
app.use('/quotes', quoteActionRouter);
app.use('/invoices', invoiceRouter);

// 404 fallback
app.use((req, res) => {
  res.status(404).json({ error: { code: 'not_found', message: 'Not found' } });
});

// Central error handler
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'invalid_json', message: 'Invalid JSON body' } });
  }
  if (res.headersSent) return next(err);
  const status =
    Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
  const code = err.code || (status >= 500 ? 'internal_error' : 'error');
  const message = err.expose ? err.message : 'Internal server error';
  if (status >= 500) console.error(err);
  res.status(status).json({ error: { code, message } });
});

const port = Number.parseInt(process.env.PORT || '3000', 10);
app.listen(port, '0.0.0.0', () => {
  console.log(`cp-livive-api listening on 0.0.0.0:${port}`);
});
