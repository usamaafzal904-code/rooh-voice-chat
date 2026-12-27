import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { signToken, publicUser, requireAuth } from '../auth.js';
import {
  SIGNUP_BONUS,
  INVITE_REWARD,
  INVITE_WELCOME,
  OWNER_COINS,
  generateInviteCode,
  addCoins,
} from '../economy.js';

const router = Router();
const AVATAR_COLORS = ['#7c5cff', '#ff5c8a', '#22c55e', '#f59e0b', '#06b6d4', '#ec4899', '#8b5cf6', '#14b8a6'];

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/signup', (req, res) => {
  const { username, email, password, displayName, inviteCode } = req.body || {};
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'username, email and password are required' });
  }
  if (!USERNAME_RE.test(username)) {
    return res.status(400).json({ error: 'Username must be 3-20 characters (letters, numbers, underscore)' });
  }
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Invalid email address' });
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const exists = db
    .prepare('SELECT id FROM users WHERE username = ? OR email = ?')
    .get(username, email);
  if (exists) return res.status(409).json({ error: 'Username or email is already registered' });

  // Optional invitation code — must belong to an existing account.
  let inviter = null;
  const code = String(inviteCode || '').trim().toUpperCase();
  if (code) {
    inviter = db.prepare('SELECT * FROM users WHERE invite_code = ?').get(code);
    if (!inviter) return res.status(400).json({ error: 'Invalid invitation code' });
  }

  const hash = bcrypt.hashSync(String(password), 10);
  const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const name = (displayName || username).toString().trim().slice(0, 40) || username;
  const myCode = generateInviteCode();

  const info = db
    .prepare(
      'INSERT INTO users (username, email, password_hash, display_name, avatar_color, invite_code, invited_by) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(username, email, hash, name, color, myCode, inviter ? inviter.id : null);

  const newId = info.lastInsertRowid;

  // Welcome bonus (+ extra when an invitation code was used).
  const welcome = SIGNUP_BONUS + (inviter ? INVITE_WELCOME : 0);
  db.prepare('UPDATE users SET coins = ? WHERE id = ?').run(welcome, newId);
  db.prepare('INSERT INTO coin_transactions (user_id, amount, type, note) VALUES (?, ?, ?, ?)').run(
    newId,
    welcome,
    'signup_bonus',
    inviter ? `Welcome bonus + invite bonus (${code})` : 'Welcome bonus'
  );

  if (inviter) {
    addCoins(inviter.id, INVITE_REWARD, 'invite_reward', `Invited @${username}`);
    db.prepare('INSERT INTO invite_rewards (inviter_id, invitee_id, coins) VALUES (?, ?, ?)').run(
      inviter.id,
      newId,
      INVITE_REWARD
    );
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(newId);
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post('/login', (req, res) => {
  const { identifier, password } = req.body || {};
  if (!identifier || !password) return res.status(400).json({ error: 'identifier and password are required' });

  const user = db
    .prepare('SELECT * FROM users WHERE username = ? OR email = ?')
    .get(identifier, identifier);
  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ error: 'Invalid username/email or password' });
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export default router;
