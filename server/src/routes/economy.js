import { Router } from 'express';
import db from '../db.js';
import { requireAuth, publicUser } from '../auth.js';
import {
  VIP_LEVELS,
  GIFTS,
  COIN_PACKAGES,
  SIGNUP_BONUS,
  GIFT_RECEIVER_SHARE,
  vipInfo,
  effectiveVipLevel,
  addCoins,
  spendCoins,
  getGift,
  getPackage,
  todayKey,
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
    packages: COIN_PACKAGES,
    transactions: transactions(req.user.id, 30),
    dailyBonusAvailable: row.last_daily_bonus !== todayKey(),
    dailyBonusAmount: vipInfo(level).dailyBonus,
  });
});

/** Claim the once-per-day coin bonus (bigger for higher VIP levels). */
router.post('/daily-bonus', (req, res) => {
  const row = meRow(req.user.id);
  if (row.last_daily_bonus === todayKey()) {
    return res.status(409).json({ error: 'Daily bonus already claimed today' });
  }
  const level = effectiveVipLevel(row);
  const amount = vipInfo(level).dailyBonus;
  db.prepare('UPDATE users SET last_daily_bonus = ? WHERE id = ?').run(todayKey(), req.user.id);
  addCoins(req.user.id, amount, 'daily_bonus', `Daily bonus (${vipInfo(level).name})`);
  res.json({ ok: true, amount, user: publicUser(meRow(req.user.id)) });
});

/** Buy a VIP level with coins. Upgrades only (no downgrade). */
router.post('/vip/upgrade', (req, res) => {
  const target = Number(req.body?.level);
  const plan = VIP_LEVELS.find((v) => v.level === target);
  if (!plan || plan.level <= 0) return res.status(400).json({ error: 'Choose a valid VIP level' });

  const row = meRow(req.user.id);
  const current = effectiveVipLevel(row);
  if (plan.level <= current) {
    return res.status(400).json({ error: `You are already ${vipInfo(current).name}` });
  }

  try {
    spendCoins(req.user.id, plan.priceCoins, 'vip_upgrade', `${plan.name} (30 days)`);
  } catch (err) {
    if (err.code === 'INSUFFICIENT_COINS') {
      return res.status(402).json({ error: `Not enough coins — ${plan.name} costs ${plan.priceCoins} coins` });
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

export default router;
