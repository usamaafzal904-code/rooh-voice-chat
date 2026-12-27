import jwt from 'jsonwebtoken';
import db from './db.js';
import { publicUserWithEconomy } from './economy.js';

const JWT_SECRET = process.env.JWT_SECRET || 'rooh-dev-secret-change-me';
const TOKEN_TTL = '30d';

export function signToken(user) {
  return jwt.sign({ sub: user.id, username: user.username }, JWT_SECRET, { expiresIn: TOKEN_TTL });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

export function publicUser(row) {
  return publicUserWithEconomy(row);
}

/** Express middleware: requires an owner or admin role. */
export function requireAdmin(req, res, next) {
  if (!req.user || (req.user.role !== 'owner' && req.user.role !== 'admin')) {
    return res.status(403).json({ error: 'Owner/admin access required' });
  }
  next();
}

export function getUserById(id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

/** Express middleware: requires `Authorization: Bearer <token>` */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = token ? verifyToken(token) : null;
  if (!payload) return res.status(401).json({ error: 'Authentication required' });
  const user = getUserById(payload.sub);
  if (!user) return res.status(401).json({ error: 'Account not found' });
  req.user = user;
  next();
}

/** Socket.IO middleware */
export function socketAuth(socket, next) {
  const token = socket.handshake.auth?.token;
  const payload = token ? verifyToken(token) : null;
  if (!payload) return next(new Error('unauthorized'));
  const user = getUserById(payload.sub);
  if (!user) return next(new Error('unauthorized'));
  socket.data.user = user;
  next();
}
