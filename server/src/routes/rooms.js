import { Router } from 'express';
import db from '../db.js';
import { requireAuth, publicUser } from '../auth.js';
import { getRoomCount, getRoomMembers } from '../presence.js';

const router = Router();
router.use(requireAuth);

function roomWithMeta(row, userId) {
  const owner = db.prepare('SELECT * FROM users WHERE id = ?').get(row.owner_id);
  const isMember = !!db
    .prepare('SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?')
    .get(row.id, userId);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    topic: row.topic,
    isPrivate: !!row.is_private,
    maxParticipants: row.max_participants,
    createdAt: row.created_at,
    owner: publicUser(owner),
    isMember,
    isOwner: row.owner_id === userId,
    liveCount: getRoomCount(row.id),
  };
}

router.get('/', (req, res) => {
  const rows = db
    .prepare(
      `SELECT r.* FROM rooms r
       WHERE r.is_private = 0
          OR r.owner_id = ?
          OR EXISTS (SELECT 1 FROM room_members m WHERE m.room_id = r.id AND m.user_id = ?)
       ORDER BY r.created_at DESC`
    )
    .all(req.user.id, req.user.id);
  res.json({ rooms: rows.map((r) => roomWithMeta(r, req.user.id)) });
});

router.get('/mine', (req, res) => {
  const rows = db
    .prepare(
      `SELECT r.* FROM rooms r
       JOIN room_members m ON m.room_id = r.id
       WHERE m.user_id = ?
       ORDER BY m.joined_at DESC`
    )
    .all(req.user.id);
  res.json({ rooms: rows.map((r) => roomWithMeta(r, req.user.id)) });
});

router.post('/', (req, res) => {
  const { name, description = '', topic = '', isPrivate = false, maxParticipants = 12 } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Room name is required' });
  const max = Math.min(Math.max(Number(maxParticipants) || 12, 2), 50);

  const info = db
    .prepare(
      'INSERT INTO rooms (name, description, topic, owner_id, is_private, max_participants) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(String(name).trim().slice(0, 60), String(description).slice(0, 200), String(topic).slice(0, 120), req.user.id, isPrivate ? 1 : 0, max);

  db.prepare('INSERT INTO room_members (room_id, user_id, role) VALUES (?, ?, ?)').run(
    info.lastInsertRowid,
    req.user.id,
    'owner'
  );

  const row = db.prepare('SELECT * FROM rooms WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ room: roomWithMeta(row, req.user.id) });
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM rooms WHERE id = ?').get(Number(req.params.id));
  if (!row) return res.status(404).json({ error: 'Room not found' });

  const isMember = !!db
    .prepare('SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?')
    .get(row.id, req.user.id);
  if (row.is_private && !isMember && row.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'This room is private' });
  }

  const members = db
    .prepare(
      `SELECT u.*, m.role, m.joined_at FROM room_members m
       JOIN users u ON u.id = m.user_id WHERE m.room_id = ? ORDER BY m.joined_at`
    )
    .all(row.id)
    .map((u) => ({ ...publicUser(u), role: u.role, joinedAt: u.joined_at }));

  res.json({
    room: roomWithMeta(row, req.user.id),
    members,
    live: getRoomMembers(row.id),
  });
});

router.post('/:id/join', (req, res) => {
  const row = db.prepare('SELECT * FROM rooms WHERE id = ?').get(Number(req.params.id));
  if (!row) return res.status(404).json({ error: 'Room not found' });

  const already = db
    .prepare('SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?')
    .get(row.id, req.user.id);
  if (!already) {
    if (row.is_private) return res.status(403).json({ error: 'This room is private — ask the owner for an invite' });
    if (getRoomCount(row.id) >= row.max_participants) {
      return res.status(409).json({ error: 'Room is full' });
    }
    db.prepare('INSERT INTO room_members (room_id, user_id, role) VALUES (?, ?, ?)').run(row.id, req.user.id, 'member');
  }
  res.json({ room: roomWithMeta(row, req.user.id) });
});

router.post('/:id/leave', (req, res) => {
  db.prepare('DELETE FROM room_members WHERE room_id = ? AND user_id = ?').run(Number(req.params.id), req.user.id);
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM rooms WHERE id = ?').get(Number(req.params.id));
  if (!row) return res.status(404).json({ error: 'Room not found' });
  if (row.owner_id !== req.user.id) return res.status(403).json({ error: 'Only the room owner can delete it' });
  db.prepare('DELETE FROM rooms WHERE id = ?').run(row.id);
  res.json({ ok: true });
});

export default router;
