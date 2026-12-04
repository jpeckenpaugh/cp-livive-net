import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { db } from './db.js';
import { httpError } from './helpers.js';

export const COOKIE_NAME = 'sid';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const BCRYPT_ROUNDS = 10;

export function hashPassword(password) {
  return bcrypt.hashSync(password, BCRYPT_ROUNDS);
}

export function verifyPassword(password, hash) {
  try {
    return bcrypt.compareSync(password, hash);
  } catch {
    return false;
  }
}

// Validates common user-input fields for signup and admin user creation.
// Returns normalized `{ name, email, password }` or throws an httpError.
export function validateUserFields(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name) throw httpError(400, 'validation_error', 'name is required');
  if (!email || !email.includes('@')) {
    throw httpError(400, 'validation_error', 'email must be a valid email address');
  }
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    throw httpError(409, 'email_taken', 'Email is already registered');
  }
  if (password.length < 6) {
    throw httpError(400, 'validation_error', 'password must be at least 6 characters');
  }
  return { name, email, password };
}

// Inserts a user with a bcrypt-hashed password and returns the public shape.
export function createUser({ name, email, password, role }) {
  const now = new Date().toISOString();
  const info = db
    .prepare('INSERT INTO users (role, name, email, password_hash, created_at) VALUES (?,?,?,?,?)')
    .run(role, name, email, hashPassword(password), now);
  return { id: Number(info.lastInsertRowid), role, name, email };
}

export function createSession(userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?,?,?,?)').run(
    token,
    userId,
    expiresAt,
    now.toISOString(),
  );
  return { token, expiresAt };
}

export function getSessionUser(token) {
  if (typeof token !== 'string' || !token) return null;
  const row = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token = ?').get(token);
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return db.prepare('SELECT id, role, name, email FROM users WHERE id = ?').get(row.user_id) || null;
}

export function deleteSession(token) {
  if (!token) return;
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function parseCookies(req) {
  const header = req.headers.cookie;
  if (!header) return {};
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim();
    let val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      val = decodeURIComponent(val);
    } catch {
      // leave as-is
    }
    out[key] = val;
  }
  return out;
}

export function requireAuth(req, res, next) {
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  const user = token ? getSessionUser(token) : null;
  if (!user) return next(httpError(401, 'unauthorized', 'Not authenticated'));
  req.user = user;
  req.sessionToken = token;
  next();
}
