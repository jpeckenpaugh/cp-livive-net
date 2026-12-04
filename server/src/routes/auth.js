import { Router } from 'express';
import { db } from '../db.js';
import {
  requireAuth,
  createSession,
  deleteSession,
  verifyPassword,
  validateUserFields,
  createUser,
  COOKIE_NAME,
  SESSION_TTL_MS,
} from '../auth.js';
import { csrfProtection } from '../middleware.js';
import { httpError, toPublicUser } from '../helpers.js';

const router = Router();

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  path: '/',
  maxAge: SESSION_TTL_MS,
};

// Create a session and attach its opaque token as the `sid` cookie.
function issueSession(res, userId) {
  const session = createSession(userId);
  res.cookie(COOKIE_NAME, session.token, COOKIE_OPTIONS);
}

router.post('/signup', (req, res) => {
  const b = req.body || {};
  const fields = validateUserFields(b);
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  const role = count === 0 ? 'admin' : 'customer';
  const user = createUser({ ...fields, role });
  issueSession(res, user.id);
  res.status(201).json({ user });
});

router.post('/login', (req, res) => {
  const b = req.body || {};
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  const password = typeof b.password === 'string' ? b.password : '';
  if (!email || !password) {
    throw httpError(401, 'invalid_credentials', 'Invalid email or password');
  }
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    throw httpError(401, 'invalid_credentials', 'Invalid email or password');
  }
  issueSession(res, user.id);
  res.json({ user: toPublicUser(user) });
});

router.post('/logout', requireAuth, csrfProtection, (req, res) => {
  deleteSession(req.sessionToken);
  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.status(204).end();
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: toPublicUser(req.user) });
});

export default router;
