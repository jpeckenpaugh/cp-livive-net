import { db } from './db.js';
import { hashPassword } from './auth.js';

const DEMO_USERS = [
  ['admin', 'Admin Owner', 'admin@cp.livive.net', 'admin123'],
  ['technician', 'Tech One', 'tech1@cp.livive.net', 'tech123'],
  ['technician', 'Tech Two', 'tech2@cp.livive.net', 'tech123'],
  ['customer', 'Client One', 'client1@cp.livive.net', 'client123'],
  ['customer', 'Client Two', 'client2@cp.livive.net', 'client123'],
  ['customer', 'Client Three', 'client3@cp.livive.net', 'client123'],
];

export function seed() {
  const enabled = process.env.SEED_DEMO !== '0' && process.env.SEED_DEMO !== 'false';
  if (!enabled) return;

  const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (count > 0) return; // already seeded — idempotent

  const now = new Date().toISOString();

  db.transaction(() => {
    const insertUser = db.prepare(
      'INSERT INTO users (role, name, email, password_hash, created_at) VALUES (?,?,?,?,?)',
    );
    const ids = {};
    for (const [role, name, email, pw] of DEMO_USERS) {
      ids[email] = insertUser.run(role, name, email, hashPassword(pw), now).lastInsertRowid;
    }

    const adminId = ids['admin@cp.livive.net'];
    const tech1 = ids['tech1@cp.livive.net'];
    const tech2 = ids['tech2@cp.livive.net'];
    const client1 = ids['client1@cp.livive.net'];
    const client2 = ids['client2@cp.livive.net'];
    const client3 = ids['client3@cp.livive.net'];

    const insertJob = db.prepare(
      `INSERT INTO jobs (customer_id, technician_id, title, description, address, status, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?)`,
    );
    const job1 = insertJob.run(
      client1, tech1, 'Living Room & Hallway Carpet Install',
      'Remove existing carpet and install new carpet in the living room and hallway, including disposal.',
      '123 Maple Street, Springfield', 'in_progress', now, now,
    ).lastInsertRowid;
    const job2 = insertJob.run(
      client2, tech2, 'Bedroom Carpet Replacement',
      'Replace worn carpet in two upstairs bedrooms with new stain-resistant carpet.',
      '456 Oak Avenue, Springfield', 'scheduled', now, now,
    ).lastInsertRowid;
    const job3 = insertJob.run(
      client3, tech1, 'Stair Runner Installation',
      'Install a carpet stair runner with binding on the main staircase.',
      '789 Pine Road, Springfield', 'pending', now, now,
    ).lastInsertRowid;

    const insertMsg = db.prepare(
      'INSERT INTO messages (job_id, sender_id, visibility, body, created_at) VALUES (?,?,?,?,?)',
    );
    // Job 1 (client1 / tech1)
    insertMsg.run(job1, client1, 'shared', 'Hi! What time will the installer arrive on Monday?', now);
    insertMsg.run(job1, adminId, 'shared', 'Tech One will arrive between 9 and 10am on Monday.', now);
    insertMsg.run(job1, adminId, 'internal', 'Subfloor is uneven near the hallway — bring extra padding.', now);
    insertMsg.run(job1, tech1, 'shared', 'On my way, ETA about 15 minutes.', now);
    // Job 2 (client2 / tech2)
    insertMsg.run(job2, client2, 'shared', 'Could we schedule the install for next Thursday morning?', now);
    insertMsg.run(job2, adminId, 'internal', 'Client prefers mornings — confirm availability.', now);
    insertMsg.run(job2, tech2, 'shared', 'Confirmed for Thursday 9am. See you then!', now);
    // Job 3 (client3 / tech1)
    insertMsg.run(job3, client3, 'shared', 'We would like a quote for the stair runner please.', now);
    insertMsg.run(job3, adminId, 'shared', 'Sure — I will come measure on Friday and send a quote.', now);
    insertMsg.run(job3, adminId, 'internal', 'Measure stairs carefully and include binding in the quote.', now);

    const insertQuote = db.prepare('INSERT INTO quotes (job_id, status, created_at) VALUES (?,?,?)');
    const insertQuoteItem = db.prepare(
      'INSERT INTO line_items (quote_id, description, quantity, unit, unit_price) VALUES (?,?,?,?,?)',
    );

    const q1 = insertQuote.run(job1, 'approved', now).lastInsertRowid;
    insertQuoteItem.run(q1, 'Carpet — living room', 180, 'sq ft', 350);
    insertQuoteItem.run(q1, 'Carpet — hallway', 60, 'sq ft', 350);
    insertQuoteItem.run(q1, 'Installation labor', 1, 'job', 45000);

    const q2 = insertQuote.run(job2, 'sent', now).lastInsertRowid;
    insertQuoteItem.run(q2, 'Carpet — two bedrooms', 240, 'sq ft', 320);
    insertQuoteItem.run(q2, 'Installation labor', 1, 'job', 38000);

    const q3 = insertQuote.run(job3, 'draft', now).lastInsertRowid;
    insertQuoteItem.run(q3, 'Stair runner carpet', 14, 'steps', 4800);
    insertQuoteItem.run(q3, 'Binding', 14, 'steps', 900);
    insertQuoteItem.run(q3, 'Installation labor', 1, 'job', 30000);

    const insertInvoice = db.prepare(
      'INSERT INTO invoices (job_id, quote_id, status, total_cents, created_at) VALUES (?,?,?,?,?)',
    );
    const insertInvoiceItem = db.prepare(
      'INSERT INTO line_items (invoice_id, description, quantity, unit, unit_price) VALUES (?,?,?,?,?)',
    );
    const quoteItems = db.prepare(
      'SELECT description, quantity, unit, unit_price FROM line_items WHERE quote_id = ? ORDER BY id',
    );

    // invoices: job1 draft, job2 sent, job3 paid (each linked to its quote)
    for (const [jobId, quoteId, status] of [
      [job1, q1, 'draft'],
      [job2, q2, 'sent'],
      [job3, q3, 'paid'],
    ]) {
      const items = quoteItems.all(quoteId);
      const total = items.reduce((sum, it) => sum + Math.round(it.quantity * it.unit_price), 0);
      const invId = insertInvoice.run(jobId, quoteId, status, total, now).lastInsertRowid;
      for (const it of items) {
        insertInvoiceItem.run(invId, it.description, it.quantity, it.unit, it.unit_price);
      }
    }
  })();

  console.log('Seed complete: 6 demo users, 3 jobs, messages, quotes, invoices.');
}
