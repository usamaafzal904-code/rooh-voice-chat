import jwt from 'jsonwebtoken';
import db from './db.js';
import { effectiveVipLevel, vipInfo, todayKey } from './economy.js';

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
  if (!row) return null;
  const level = effectiveVipLevel(row);
  const info = vipInfo(level);
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    bio: row.bio,
    avatarColor: row.avatar_color,
    createdAt: row.created_at,
    coins: Number(row.coins) || 0,
    vipLevel: level,
    vipName: info.name,
    vipBadge: info.badge,
    vipColor: info.color,
    vipExpiresAt: level > 0 ? row.vip_expires_at : null,
    vipPoints: Number(row.vip_points) || 0,
    dailyBonusAvailable: row.last_daily_bonus !== todayKey(),
  };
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
