import db from './db.js';

/**
 * Rooh economy v3: VIP 1-8 (coins only), daily task (500,000 coins, 7-day cycle),
 * invite codes, gifts, lucky gifts, offline merchants, owner coin distribution.
 * All balances live in SQLite so they follow the account across devices.
 */

export const VIP_LEVELS = [
  { level: 0, name: 'Member', badge: '🌱', color: '#8a86a3', priceCoins: 0, dailyBonus: 500000, roomLimit: 12, perks: ['Create rooms up to 12 people', 'Send gifts', 'Daily task 500,000 coins'] },
  { level: 1, name: 'VIP 1', badge: '🥉', color: '#cd7f32', priceCoins: 1000, dailyBonus: 500000, roomLimit: 20, perks: ['VIP 1 badge', 'Rooms up to 20 people', 'VIP-only rooms', 'Daily task 500,000 coins'] },
  { level: 2, name: 'VIP 2', badge: '🥈', color: '#c0c0c0', priceCoins: 5000, dailyBonus: 500000, roomLimit: 30, perks: ['VIP 2 badge', 'Rooms up to 30 people', 'Priority in room list', 'Special gift effects'] },
  { level: 3, name: 'VIP 3', badge: '🥇', color: '#ffd700', priceCoins: 20000, dailyBonus: 500000, roomLimit: 40, perks: ['VIP 3 badge', 'Rooms up to 40 people', 'Gold entrance effect', 'Lucky gift bonus'] },
  { level: 4, name: 'VIP 4', badge: '💎', color: '#67e8f9', priceCoins: 60000, dailyBonus: 500000, roomLimit: 50, perks: ['VIP 4 badge', 'Rooms up to 50 people', 'Diamond entrance effect', 'Exclusive frames'] },
  { level: 5, name: 'VIP 5', badge: '👑', color: '#f472b6', priceCoins: 150000, dailyBonus: 500000, roomLimit: 60, perks: ['VIP 5 badge', 'Rooms up to 60 people', 'Crown entrance effect', 'Lucky gift bonus'] },
  { level: 6, name: 'VIP 6', badge: '🔥', color: '#fb923c', priceCoins: 400000, dailyBonus: 500000, roomLimit: 70, perks: ['VIP 6 badge', 'Rooms up to 70 people', 'Flame entrance effect', 'Exclusive gifts'] },
  { level: 7, name: 'VIP 7', badge: '⭐', color: '#a78bfa', priceCoins: 1000000, dailyBonus: 500000, roomLimit: 85, perks: ['VIP 7 badge', 'Rooms up to 85 people', 'Star entrance effect', 'Exclusive gifts'] },
  { level: 8, name: 'VIP 8', badge: '🏆', color: '#fde047', priceCoins: 2500000, dailyBonus: 500000, roomLimit: 100, perks: ['VIP 8 badge', 'Rooms up to 100 people', 'Legend entrance effect', 'All exclusive gifts'] },
];

export const GIFTS = [
  { id: 'rose', name: 'Rose', emoji: '🌹', coins: 10 },
  { id: 'heart', name: 'Heart', emoji: '💖', coins: 25 },
  { id: 'coffee', name: 'Coffee', emoji: '☕', coins: 50 },
  { id: 'cake', name: 'Cake', emoji: '🎂', coins: 100 },
  { id: 'crown', name: 'Crown', emoji: '👑', coins: 300 },
  { id: 'rocket', name: 'Rocket', emoji: '🚀', coins: 800 },
  { id: 'diamond', name: 'Diamond', emoji: '💎', coins: 2000 },
  { id: 'sportscar', name: 'Sports Car', emoji: '🏎️', coins: 5000 },
  { id: 'yacht', name: 'Yacht', emoji: '🛥️', coins: 12000 },
  { id: 'castle', name: 'Castle', emoji: '🏰', coins: 30000 },
];

/** Lucky gift: sender pays `coins`, receiver wins coins * multiplier. */
export const LUCKY_GIFTS = [
  { id: 'lucky_bag', name: 'Lucky Bag', emoji: '🎁', coins: 100 },
  { id: 'lucky_box', name: 'Lucky Box', emoji: '📦', coins: 500 },
  { id: 'lucky_chest', name: 'Lucky Chest', emoji: '🧰', coins: 2000 },
  { id: 'lucky_rocket', name: 'Lucky Rocket', emoji: '🚀', coins: 10000 },
];

/** Multiplier table for lucky gifts (weighted). */
export const LUCKY_MULTIPLIERS = [
  { mult: 0.5, weight: 30 },
  { mult: 1, weight: 30 },
  { mult: 2, weight: 20 },
  { mult: 5, weight: 12 },
  { mult: 10, weight: 5 },
  { mult: 50, weight: 2 },
  { mult: 100, weight: 1 },
];

export const EMOJIS = ['😂', '😍', '🔥', '👏', '🎉', '😮', '😢', '❤️', '👍', '🙏', '💯', '🤩'];

export const COIN_PACKAGES = [
  { id: 'starter', coins: 100, priceLabel: '$0.99', bonus: 0 },
  { id: 'popular', coins: 550, priceLabel: '$4.99', bonus: 50 },
  { id: 'value', coins: 1200, priceLabel: '$9.99', bonus: 200 },
  { id: 'mega', coins: 2600, priceLabel: '$19.99', bonus: 600 },
  { id: 'ultra', coins: 7000, priceLabel: '$49.99', bonus: 2000 },
];

export const SIGNUP_BONUS = 100;
export const GIFT_RECEIVER_SHARE = 0.5; // receiver gets 50% of gift value as coins
export const DAILY_TASK_COINS = 500000; // 5 lakh per day
export const DAILY_CYCLE_DAYS = 7;
export const DAILY_CYCLE_BONUS = 1000000; // day-7 bonus
export const INVITE_REWARD = 100000; // inviter gets this when invitee signs up
export const INVITE_WELCOME = 50000; // invitee extra welcome coins
export const OWNER_COINS = 1_000_000_000_000_000; // 1 quadrillion (trillion+)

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

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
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
    role: row.role || 'user',
    inviteCode: row.invite_code || null,
    dailyBonusAvailable: row.last_daily_bonus !== todayKey(),
    dailyCycleDay: Number(row.daily_cycle_day) || 0,
  };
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

export function getLuckyGift(id) {
  return LUCKY_GIFTS.find((g) => g.id === id) || null;
}

export function getPackage(id) {
  return COIN_PACKAGES.find((p) => p.id === id) || null;
}

export function rollLuckyMultiplier() {
  const total = LUCKY_MULTIPLIERS.reduce((s, m) => s + m.weight, 0);
  let r = Math.random() * total;
  for (const m of LUCKY_MULTIPLIERS) {
    r -= m.weight;
    if (r <= 0) return m.mult;
  }
  return 1;
}

/** Generate a unique 6-character invite code. */
export function generateInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    const exists = db.prepare('SELECT 1 FROM users WHERE invite_code = ?').get(code);
    if (!exists) return code;
  }
  return `R${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

/** Daily task state for a user: cycle day (1..7), whether claimed today. */
export function dailyState(row) {
  const today = todayKey();
  const claimedToday = row.last_daily_bonus === today;
  const cycleDay = Number(row.daily_cycle_day) || 0;
  return {
    available: !claimedToday,
    cycleDay,
    cycleDays: DAILY_CYCLE_DAYS,
    amount: DAILY_TASK_COINS,
    day7Bonus: DAILY_CYCLE_BONUS,
    nextDay: claimedToday ? (cycleDay % DAILY_CYCLE_DAYS) + 1 : (cycleDay % DAILY_CYCLE_DAYS) + 1,
  };
}
