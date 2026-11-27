const crypto = require('node:crypto');
const config = require('../config');
const db = require('../db');
const { unauthorized, forbidden } = require('./http');

// ---- Password (scrypt bawaan Node) ----
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const test = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(test, Buffer.from(hash, 'hex'));
}

// ---- Token JWT (HS256) ----
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const sign = (data) => crypto.createHmac('sha256', config.jwtSecret).update(data).digest('base64url');

function signToken(userId, days = 7) {
  const head = b64({ alg: 'HS256', typ: 'JWT' });
  const payload = b64({ sub: userId, exp: Math.floor(Date.now() / 1000) + days * 86400 });
  return `${head}.${payload}.${sign(`${head}.${payload}`)}`;
}
function verifyToken(token) {
  const [h, p, s] = String(token).split('.');
  if (!h || !p || !s) return null;
  const expected = Buffer.from(sign(`${h}.${p}`));
  const given = Buffer.from(s);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  const payload = JSON.parse(Buffer.from(p, 'base64url').toString());
  return payload.exp > Date.now() / 1000 ? payload : null;
}

// ---- Middleware ----
// requireAuth()           -> harus login
// requireAuth('merchant') -> harus login dengan role tertentu
const requireAuth = (...roles) => (ctx) => {
  const header = ctx.req.headers.authorization || '';
  const payload = header.startsWith('Bearer ') ? verifyToken(header.slice(7)) : null;
  if (!payload) throw unauthorized();
  const user = db.prepare('SELECT id, name, email, role, deleted_at FROM users WHERE id = ?').get(payload.sub);
  if (!user || user.deleted_at) throw unauthorized();
  if (roles.length && !roles.includes(user.role)) throw forbidden();
  ctx.user = user;
};

module.exports = { hashPassword, verifyPassword, signToken, requireAuth };
