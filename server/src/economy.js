import db from './db.js';

/**
 * Rooh economy: VIP levels, coins, gifts, recharge packages.
 * All balances live in SQLite so they follow the account across devices.
 */

export const VIP_LEVELS = [
  { level: 0, name: 'Member', badge: '🌱', color: '#7d7899', priceCoins: 0, dailyBonus: 20, roomLimit: 12, perks: ['Create rooms up to 12 people', 'Send gifts', 'Daily bonus 20 coins'] },
  { level: 1, name: 'VIP Bronze', badge: '🥉', color: '#cd7f32', priceCoins: 500, dailyBonus: 40, roomLimit: 20, perks: ['Bronze badge on your avatar', 'Create rooms up to 20 people', 'Daily bonus 40 coins', 'VIP-only rooms'] },
  { level: 2, name: 'VIP Silver', badge: '🥈', color: '#c0c0c0', priceCoins: 1500, dailyBonus: 80, roomLimit: 30, perks: ['Silver badge', 'Rooms up to 30 people', 'Daily bonus 80 coins', 'Priority in room list'] },
  { level: 3, name: 'VIP Gold', badge: '🥇', color: '#ffd700', priceCoins: 4000, dailyBonus: 150, roomLimit: 50, perks: ['Gold badge', 'Rooms up to 50 people', 'Daily bonus 150 coins', 'Gold gift effects'] },
  { level: 4, name: 'VIP Diamond', badge: '💎', color: '#67e8f9', priceCoins: 10000, dailyBonus: 300, roomLimit: 100, perks: ['Diamond badge', 'Rooms up to 100 people', 'Daily bonus 300 coins', 'Exclusive Diamond rooms'] },
];

export const GIFTS = [
  { id: 'rose', name: 'Rose', emoji: '🌹', coins: 10 },
  { id: 'heart', name: 'Heart', emoji: '💖', coins: 25 },
  { id: 'coffee', name: 'Coffee', emoji: '☕', coins: 50 },
  { id: 'cake', name: 'Cake', emoji: '🎂', coins: 100 },
  { id: 'crown', name: 'Crown', emoji: '👑', coins: 300 },
  { id: 'rocket', name: 'Rocket', emoji: '🚀', coins: 800 },
  { id: 'diamond', name: 'Diamond', emoji: '💎', coins: 2000 },
];

export const COIN_PACKAGES = [
  { id: 'starter', coins: 100, priceLabel: '$0.99', bonus: 0 },
  { id: 'popular', coins: 550, priceLabel: '$4.99', bonus: 50 },
  { id: 'value', coins: 1200, priceLabel: '$9.99', bonus: 200 },
  { id: 'mega', coins: 2600, priceLabel: '$19.99', bonus: 600 },
  { id: 'ultra', coins: 7000, priceLabel: '$49.99', bonus: 2000 },
];

export const SIGNUP_BONUS = 100;
export const GIFT_RECEIVER_SHARE = 0.5; // receiver gets 50% of gift value as coins

export function vipInfo(level) {
  return VIP_LEVELS.find((v) => v.level === level) || VIP_LEVELS[0];
}

/** Effective VIP level: 0 when the subscription has expired. */
export function effectiveVipLevel(user) {
  if (!user) return 0;
  const level = Number(user.vip_level) || 0;
  if (level <= 0) return 0;
  if (user.vip_expires_at && new Date(user.vip_expires_at).getTime() < Date.now()) return 0;
  return level;
}

export function vipExpired(user) {
  return (Number(user?.vip_level) || 0) > 0 && effectiveVipLevel(user) === 0;
}

export function publicUserWithEconomy(row) {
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

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function addCoins(userId, amount, type, note = '') {
  const delta = Math.trunc(Number(amount) || 0);
  if (!delta) return;
  db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(delta, userId);
  db.prepare('INSERT INTO coin_transactions (user_id, amount, type, note) VALUES (?, ?, ?, ?)').run(
    userId,
    delta,
    type,
    String(note).slice(0, 160)
  );
}

export function spendCoins(userId, amount, type, note = '') {
  const cost = Math.trunc(Number(amount) || 0);
  if (cost <= 0) throw new Error('Invalid amount');
  const row = db.prepare('SELECT coins FROM users WHERE id = ?').get(userId);
  if (!row) throw new Error('Account not found');
  if (Number(row.coins) < cost) {
    const err = new Error('Not enough coins');
    err.code = 'INSUFFICIENT_COINS';
    throw err;
  }
  db.prepare('UPDATE users SET coins = coins - ? WHERE id = ?').run(cost, userId);
  db.prepare('INSERT INTO coin_transactions (user_id, amount, type, note) VALUES (?, ?, ?, ?)').run(
    userId,
    -cost,
    type,
    String(note).slice(0, 160)
  );
}

export function getGift(id) {
  return GIFTS.find((g) => g.id === id) || null;
}

export function getPackage(id) {
  return COIN_PACKAGES.find((p) => p.id === id) || null;
}
