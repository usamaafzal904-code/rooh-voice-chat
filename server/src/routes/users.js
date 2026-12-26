import { Router } from 'express';
import db from '../db.js';
import { requireAuth, publicUser } from '../auth.js';

const router = Router();

router.use(requireAuth);

router.patch('/me', (req, res) => {
  const { displayName, bio, avatarColor } = req.body || {};
  const current = req.user;

  const nextName =
    typeof displayName === 'string' && displayName.trim()
      ? displayName.trim().slice(0, 40)
      : current.display_name;
  const nextBio = typeof bio === 'string' ? bio.slice(0, 160) : current.bio;
  const nextColor =
    typeof avatarColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(avatarColor)
      ? avatarColor
      : current.avatar_color;

  db.prepare('UPDATE users SET display_name = ?, bio = ?, avatar_color = ? WHERE id = ?').run(
    nextName,
    nextBio,
    nextColor,
    current.id
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(current.id);
  res.json({ user: publicUser(updated) });
});

router.get('/search', (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ users: [] });
  const rows = db
    .prepare(
      `SELECT * FROM users
       WHERE (username LIKE ? OR display_name LIKE ?) AND id != ?
       ORDER BY username LIMIT 20`
    )
    .all(`%${q}%`, `%${q}%`, req.user.id);
  res.json({ users: rows.map(publicUser) });
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(req.params.id));
  if (!row) return res.status(404).json({ error: 'User not found' });
  res.json({ user: publicUser(row) });
});

export default router;
