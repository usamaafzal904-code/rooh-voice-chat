import { Router } from 'express';
import db from '../db.js';
import { requireAuth, publicUser } from '../auth.js';

const router = Router();
router.use(requireAuth);

router.get('/history', (req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*, cu.username AS caller_username, cu.display_name AS caller_name, cu.avatar_color AS caller_color,
              ce.username AS callee_username, ce.display_name AS callee_name, ce.avatar_color AS callee_color
       FROM call_logs c
       JOIN users cu ON cu.id = c.caller_id
       JOIN users ce ON ce.id = c.callee_id
       WHERE c.caller_id = ? OR c.callee_id = ?
       ORDER BY c.started_at DESC LIMIT 50`
    )
    .all(req.user.id, req.user.id);

  res.json({
    calls: rows.map((r) => ({
      id: r.id,
      callId: r.call_id,
      direction: r.caller_id === req.user.id ? 'outgoing' : 'incoming',
      status: r.status,
      durationSeconds: r.duration_seconds,
      startedAt: r.started_at,
      peer:
        r.caller_id === req.user.id
          ? { id: r.callee_id, username: r.callee_username, displayName: r.callee_name, avatarColor: r.callee_color }
          : { id: r.caller_id, username: r.caller_username, displayName: r.caller_name, avatarColor: r.caller_color },
    })),
  });
});

export default router;
