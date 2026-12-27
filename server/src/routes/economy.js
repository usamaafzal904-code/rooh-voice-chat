import { Router } from 'express';
import db from '../db.js';
import { requireAuth, requireAdmin, publicUser } from '../auth.js';
import {
  VIP_LEVELS,
  GIFTS,
  LUCKY_GIFTS,
  LUCKY_MULTIPLIERS,
  EMOJIS,
  COIN_PACKAGES,
  GIFT_RECEIVER_SHARE,
  DAILY_TASK_COINS,
  DAILY_CYCLE_DAYS,
  DAILY_CYCLE_BONUS,
  INVITE_REWARD,
  INVITE_WELCOME,
  vipInfo,
  effectiveVipLevel,
  addCoins,
  spendCoins,
  getGift,
  getLuckyGift,
  getPackage,
  todayKey,
  dailyState,
  rollLuckyMultiplier,
} from '../economy.js';

const router = Router();
router.use(requireAuth);

function meRow(userId) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
}

function transactions(userId, limit = 50) {
  return db
    .prepare('SELECT * FROM coin_transactions WHERE user_id = ? ORDER BY id DESC LIMIT ?')
    .all(userId, limit)
    .map((t) => ({
      id: t.id,
      amount: t.amount,
      type: t.type,
      note: t.note,
      createdAt: t.created_at,
    }));
}

function inviteStats(userId) {
  const invited = db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.avatar_color, u.created_at, r.coins
       FROM invite_rewards r JOIN users u ON u.id = r.invitee_id
       WHERE r.inviter_id = ? ORDER BY r.id DESC LIMIT 50`
    )
    .all(userId);
  const total = db
    .prepare('SELECT COALESCE(SUM(coins), 0) AS s FROM invite_rewards WHERE inviter_id = ?')
    .get(userId).s;
  return {
    rewardPerInvite: INVITE_REWARD,
    inviteeWelcome: INVITE_WELCOME,
    totalEarned: Number(total) || 0,
    invitedCount: invited.length,
    invited: invited.map((u) => ({
      id: u.id,
      username: u.username,
      displayName: u.display_name,
      avatarColor: u.avatar_color,
      createdAt: u.created_at,
      reward: u.coins,
    })),
  };
}

function merchantsList() {
  return db
    .prepare('SELECT * FROM merchants WHERE active = 1 ORDER BY id')
    .all()
    .map((m) => ({ id: m.id, name: m.name, contact: m.contact, region: m.region, note: m.note }));
}

/** Everything the client needs to render the VIP + coins screens. */
router.get('/overview', (req, res) => {
  const row = meRow(req.user.id);
  const level = effectiveVipLevel(row);
  res.json({
    user: publicUser(row),
    vip: {
      level,
      info: vipInfo(level),
      levels: VIP_LEVELS,
      expiresAt: level > 0 ? row.vip_expires_at : null,
      points: Number(row.vip_points) || 0,
    },
    gifts: GIFTS,
    luckyGifts: LUCKY_GIFTS,
    luckyMultipliers: LUCKY_MULTIPLIERS,
    emojis: EMOJIS,
    packages: COIN_PACKAGES,
    merchants: merchantsList(),
    transactions: transactions(req.user.id, 30),
    daily: dailyState(row),
    dailyBonusAvailable: row.last_daily_bonus !== todayKey(),
    dailyBonusAmount: DAILY_TASK_COINS,
    invite: { code: row.invite_code, ...inviteStats(req.user.id) },
  });
});

/** Daily task: 500,000 coins per day, 7-day cycle with a day-7 bonus. */
router.post('/daily-task', (req, res) => {
  const row = meRow(req.user.id);
  const today = todayKey();
  if (row.last_daily_bonus === today) {
    return res.status(409).json({ error: 'Daily task already claimed today — come back tomorrow' });
  }

  let cycleDay = Number(row.daily_cycle_day) || 0;
  // A new cycle starts after day 7.
  if (cycleDay >= DAILY_CYCLE_DAYS) cycleDay = 0;
  cycleDay += 1;

  let amount = DAILY_TASK_COINS;
  let note = `Daily task day ${cycleDay}/${DAILY_CYCLE_DAYS}`;
  if (cycleDay === DAILY_CYCLE_DAYS) {
    amount += DAILY_CYCLE_BONUS;
    note = `Daily task day 7/7 + cycle bonus`;
  }

  db.prepare('UPDATE users SET last_daily_bonus = ?, daily_cycle_day = ? WHERE id = ?').run(today, cycleDay, req.user.id);
  addCoins(req.user.id, amount, 'daily_task', note);

  res.json({
    ok: true,
    amount,
    cycleDay,
    cycleDays: DAILY_CYCLE_DAYS,
    cycleComplete: cycleDay === DAILY_CYCLE_DAYS,
    user: publicUser(meRow(req.user.id)),
  });
});

/** Backwards-compatible alias. */
router.post('/daily-bonus', (req, res, next) => {
  req.url = '/daily-task';
  router.handle(req, res, next);
});

/** Buy a VIP level with coins only. Any higher level can be bought directly. */
router.post('/vip/upgrade', (req, res) => {
  const target = Number(req.body?.level);
  const plan = VIP_LEVELS.find((v) => v.level === target);
  if (!plan || plan.level <= 0) return res.status(400).json({ error: 'Choose a valid VIP level (1-8)' });

  const row = meRow(req.user.id);
  const current = effectiveVipLevel(row);
  if (plan.level <= current) {
    return res.status(400).json({ error: `You are already ${vipInfo(current).name}` });
  }

  try {
    spendCoins(req.user.id, plan.priceCoins, 'vip_upgrade', `${plan.name} (30 days)`);
  } catch (err) {
    if (err.code === 'INSUFFICIENT_COINS') {
      return res.status(402).json({ error: `Not enough coins — ${plan.name} costs ${plan.priceCoins.toLocaleString()} coins` });
    }
    throw err;
  }

  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('UPDATE users SET vip_level = ?, vip_expires_at = ?, vip_points = vip_points + ? WHERE id = ?').run(
    plan.level,
    expires,
    plan.priceCoins,
    req.user.id
  );
  db.prepare('INSERT INTO vip_purchases (user_id, level, coins, days) VALUES (?, ?, ?, ?)').run(
    req.user.id,
    plan.level,
    plan.priceCoins,
    30
  );

  res.json({ ok: true, user: publicUser(meRow(req.user.id)), vip: { level: plan.level, info: plan, expiresAt: expires } });
});

/**
 * Recharge coins.
 * NOTE: this is a DEMO top-up — no real payment is taken. The order is recorded
 * with status 'demo_completed' and coins are credited immediately. Wire a real
 * payment provider (Stripe / Google Play Billing) before charging real money.
 */
router.post('/recharge', (req, res) => {
  const pkg = getPackage(String(req.body?.packageId || ''));
  if (!pkg) return res.status(400).json({ error: 'Unknown coin package' });
  const total = pkg.coins + pkg.bonus;

  db.prepare(
    'INSERT INTO recharge_orders (user_id, package_id, coins, price_label, status) VALUES (?, ?, ?, ?, ?)'
  ).run(req.user.id, pkg.id, total, pkg.priceLabel, 'demo_completed');
  addCoins(req.user.id, total, 'recharge', `${pkg.coins} + ${pkg.bonus} bonus (demo top-up)`);

  res.json({ ok: true, credited: total, demo: true, user: publicUser(meRow(req.user.id)) });
});

/** Send a gift to another user (optionally inside a room). */
router.post('/gifts/send', (req, res) => {
  const gift = getGift(String(req.body?.giftId || ''));
  if (!gift) return res.status(400).json({ error: 'Unknown gift' });
  const toUserId = Number(req.body?.toUserId);
  if (!toUserId || toUserId === req.user.id) return res.status(400).json({ error: 'Choose someone else to gift' });

  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(toUserId);
  if (!target) return res.status(404).json({ error: 'User not found' });

  const roomId = req.body?.roomId ? Number(req.body.roomId) : null;
  if (roomId) {
    const room = db.prepare('SELECT id FROM rooms WHERE id = ?').get(roomId);
    if (!room) return res.status(404).json({ error: 'Room not found' });
  }

  try {
    spendCoins(req.user.id, gift.coins, 'gift_sent', `${gift.emoji} ${gift.name} → @${target.username}`);
  } catch (err) {
    if (err.code === 'INSUFFICIENT_COINS') {
      return res.status(402).json({ error: `Not enough coins — ${gift.name} costs ${gift.coins} coins` });
    }
    throw err;
  }

  const share = Math.floor(gift.coins * GIFT_RECEIVER_SHARE);
  if (share > 0) addCoins(toUserId, share, 'gift_received', `${gift.emoji} ${gift.name} from @${req.user.username}`);

  const info = db
    .prepare(
      'INSERT INTO gift_events (room_id, from_user_id, to_user_id, gift_id, gift_name, gift_emoji, coins) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(roomId, req.user.id, toUserId, gift.id, gift.name, gift.emoji, gift.coins);

  res.json({
    ok: true,
    gift: { ...gift, id: info.lastInsertRowid },
    receiverShare: share,
    user: publicUser(meRow(req.user.id)),
  });
});

/** Send a lucky gift: sender pays the price, receiver wins price × random multiplier. */
router.post('/lucky/send', (req, res) => {
  const gift = getLuckyGift(String(req.body?.giftId || ''));
  if (!gift) return res.status(400).json({ error: 'Unknown lucky gift' });
  const toUserId = Number(req.body?.toUserId);
  if (!toUserId || toUserId === req.user.id) return res.status(400).json({ error: 'Choose someone else to gift' });

  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(toUserId);
  if (!target) return res.status(404).json({ error: 'User not found' });

  const roomId = req.body?.roomId ? Number(req.body.roomId) : null;
  if (roomId) {
    const room = db.prepare('SELECT id FROM rooms WHERE id = ?').get(roomId);
    if (!room) return res.status(404).json({ error: 'Room not found' });
  }

  try {
    spendCoins(req.user.id, gift.coins, 'lucky_gift_sent', `${gift.emoji} ${gift.name} → @${target.username}`);
  } catch (err) {
    if (err.code === 'INSUFFICIENT_COINS') {
      return res.status(402).json({ error: `Not enough coins — ${gift.name} costs ${gift.coins} coins` });
    }
    throw err;
  }

  const multiplier = rollLuckyMultiplier();
  const payout = Math.floor(gift.coins * multiplier);
  if (payout > 0) {
    addCoins(toUserId, payout, 'lucky_gift_won', `${gift.emoji} ${gift.name} x${multiplier} from @${req.user.username}`);
  }

  const info = db
    .prepare(
      'INSERT INTO lucky_gift_events (room_id, from_user_id, to_user_id, gift_id, gift_name, gift_emoji, coins, multiplier, payout) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(roomId, req.user.id, toUserId, gift.id, gift.name, gift.emoji, gift.coins, multiplier, payout);

  res.json({
    ok: true,
    lucky: { id: info.lastInsertRowid, ...gift, multiplier, payout },
    user: publicUser(meRow(req.user.id)),
  });
});

/** Recent gifts (global or for one room). */
router.get('/gifts/recent', (req, res) => {
  const roomId = req.query.roomId ? Number(req.query.roomId) : null;
  const rows = roomId
    ? db
        .prepare(
          `SELECT g.*, fu.username AS from_username, fu.display_name AS from_name, fu.avatar_color AS from_color,
                  tu.username AS to_username, tu.display_name AS to_name, tu.avatar_color AS to_color
           FROM gift_events g JOIN users fu ON fu.id = g.from_user_id JOIN users tu ON tu.id = g.to_user_id
           WHERE g.room_id = ? ORDER BY g.id DESC LIMIT 30`
        )
        .all(roomId)
    : db
        .prepare(
          `SELECT g.*, fu.username AS from_username, fu.display_name AS from_name, fu.avatar_color AS from_color,
                  tu.username AS to_username, tu.display_name AS to_name, tu.avatar_color AS to_color
           FROM gift_events g JOIN users fu ON fu.id = g.from_user_id JOIN users tu ON tu.id = g.to_user_id
           ORDER BY g.id DESC LIMIT 30`
        )
        .all();

  res.json({
    gifts: rows.map((g) => ({
      id: g.id,
      roomId: g.room_id,
      giftId: g.gift_id,
      giftName: g.gift_name,
      giftEmoji: g.gift_emoji,
      coins: g.coins,
      createdAt: g.created_at,
      from: { id: g.from_user_id, username: g.from_username, displayName: g.from_name, avatarColor: g.from_color },
      to: { id: g.to_user_id, username: g.to_username, displayName: g.to_name, avatarColor: g.to_color },
    })),
  });
});

router.get('/transactions', (req, res) => {
  res.json({ transactions: transactions(req.user.id, 100) });
});

/** Invitation dashboard for the current user. */
router.get('/invite', (req, res) => {
  const row = meRow(req.user.id);
  res.json({ code: row.invite_code, ...inviteStats(req.user.id) });
});

/** Offline coin merchants (official sellers). */
router.get('/merchants', (_req, res) => {
  res.json({ merchants: merchantsList() });
});

// ---------------- Owner / admin ----------------

/** List users (owner/admin only). */
router.get('/admin/users', requireAdmin, (req, res) => {
  const q = String(req.query.q || '').trim();
  const rows = q
    ? db
        .prepare('SELECT * FROM users WHERE username LIKE ? OR display_name LIKE ? ORDER BY id DESC LIMIT 100')
        .all(`%${q}%`, `%${q}%`)
    : db.prepare('SELECT * FROM users ORDER BY id DESC LIMIT 100').all();
  res.json({ users: rows.map(publicUser) });
});

/** Owner distributes coins to any user. */
router.post('/admin/grant', requireAdmin, (req, res) => {
  const targetId = Number(req.body?.userId);
  const amount = Math.trunc(Number(req.body?.amount));
  const note = String(req.body?.note || 'Owner coin distribution').slice(0, 120);
  if (!targetId || !amount) return res.status(400).json({ error: 'userId and amount are required' });
  if (amount < 0 && req.user.role !== 'owner') return res.status(403).json({ error: 'Only the owner can deduct coins' });

  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId);
  if (!target) return res.status(404).json({ error: 'User not found' });

  if (amount > 0) {
    addCoins(targetId, amount, 'owner_grant', note);
  } else {
    const row = db.prepare('SELECT coins FROM users WHERE id = ?').get(targetId);
    if (Number(row.coins) < Math.abs(amount)) return res.status(402).json({ error: 'User does not have that many coins' });
    addCoins(targetId, amount, 'owner_deduct', note);
  }

  db.prepare('INSERT INTO admin_logs (admin_id, target_user_id, action, amount, note) VALUES (?, ?, ?, ?, ?)').run(
    req.user.id,
    targetId,
    amount > 0 ? 'grant' : 'deduct',
    amount,
    note
  );

  res.json({ ok: true, user: publicUser(meRow(targetId)) });
});

/** Owner sets a user's role (user / admin). */
router.post('/admin/role', requireAdmin, (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Only the owner can change roles' });
  const targetId = Number(req.body?.userId);
  const role = String(req.body?.role || '');
  if (!['user', 'admin'].includes(role)) return res.status(400).json({ error: 'role must be user or admin' });
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (target.role === 'owner') return res.status(400).json({ error: 'The owner role cannot be changed' });
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, targetId);
  res.json({ ok: true, user: publicUser(meRow(targetId)) });
});

/** Owner adds an offline merchant. */
router.post('/admin/merchants', requireAdmin, (req, res) => {
  const { name, contact = '', region = '', note = '' } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Merchant name is required' });
  const info = db
    .prepare('INSERT INTO merchants (name, contact, region, note) VALUES (?, ?, ?, ?)')
    .run(String(name).trim().slice(0, 60), String(contact).slice(0, 80), String(region).slice(0, 60), String(note).slice(0, 160));
  res.status(201).json({ merchant: { id: info.lastInsertRowid, name, contact, region, note } });
});

router.delete('/admin/merchants/:id', requireAdmin, (req, res) => {
  db.prepare('UPDATE merchants SET active = 0 WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

router.get('/admin/logs', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT l.*, a.username AS admin_username, t.username AS target_username
       FROM admin_logs l JOIN users a ON a.id = l.admin_id LEFT JOIN users t ON t.id = l.target_user_id
       ORDER BY l.id DESC LIMIT 50`
    )
    .all();
  res.json({
    logs: rows.map((l) => ({
      id: l.id,
      admin: l.admin_username,
      target: l.target_username,
      action: l.action,
      amount: l.amount,
      note: l.note,
      createdAt: l.created_at,
    })),
  });
});

export default router;
