import { httpError } from './helpers.js';

// Reject non-GET authenticated requests that don't carry the anti-CSRF header.
export function csrfProtection(req, res, next) {
  const method = (req.method || '').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next();
  const h = req.headers['x-requested-with'];
  if (typeof h === 'string' && h.toLowerCase() === 'xmlhttprequest') return next();
  return next(httpError(403, 'csrf_failed', 'Missing or invalid X-Requested-With header'));
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(httpError(401, 'unauthorized', 'Not authenticated'));
    if (!roles.includes(req.user.role)) {
      return next(httpError(403, 'forbidden', 'Insufficient permissions'));
    }
    next();
  };
}
