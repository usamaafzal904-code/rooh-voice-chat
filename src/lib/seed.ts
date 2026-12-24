import type { Room, User, VipPlan } from './types';

export const DEFAULT_ME: User = {
  id: 'me',
  name: 'ROOH Demo User',
  emoji: '🐱',
  coins: 0,
  vipTier: 'none',
  vipUntil: null,
  isAdmin: true,
  joinedAt: new Date().toISOString(),
};

export const SEED_ROOMS: Room[] = [
  { id: 'r1', name: 'Pink Lounge', topic: 'Open mic — sab aa jao, gupshup karte hain', hostName: 'Ayesha', listeners: 42, vipOnly: false, coinPerMin: 0, isLive: true },
  { id: 'r2', name: 'Late Night Chill', topic: 'Raat ke 2 baje wali baatein 🌙', hostName: 'Bilal', listeners: 18, vipOnly: false, coinPerMin: 0, isLive: true },
  { id: 'r3', name: 'VIP Gold Room', topic: 'Sirf VIP members ke liye', hostName: 'Hina', listeners: 9, vipOnly: true, coinPerMin: 0, isLive: true },
  { id: 'r4', name: 'Music & Mic', topic: 'Gaana bajao, mic pakro', hostName: 'Zain', listeners: 0, vipOnly: false, coinPerMin: 0, isLive: false },
];

export const SEED_USERS: User[] = [
  { id: 'u1', name: 'Ayesha', emoji: '🌸', coins: 1200, vipTier: 'vip2', vipUntil: null, isAdmin: false, joinedAt: new Date().toISOString() },
  { id: 'u2', name: 'Bilal', emoji: '🎧', coins: 340, vipTier: 'none', vipUntil: null, isAdmin: false, joinedAt: new Date().toISOString() },
  { id: 'u3', name: 'Hina', emoji: '💎', coins: 5000, vipTier: 'vip3', vipUntil: null, isAdmin: false, joinedAt: new Date().toISOString() },
];

/** Demo VIP ladder: VIP 1 → VIP 7 (VIP 7 is the highest). Purchasing is disabled in the demo. */
export const VIP_PLANS: VipPlan[] = [
  { tier: 'vip1', name: 'VIP 1', price: 500, days: 30, perks: ['VIP 1 badge', 'Room mein pehle seat'] },
  { tier: 'vip2', name: 'VIP 2', price: 1000, days: 30, perks: ['VIP 2 badge', 'Colored naam'] },
  { tier: 'vip3', name: 'VIP 3', price: 2000, days: 30, perks: ['VIP 3 badge', 'VIP rooms access'] },
  { tier: 'vip4', name: 'VIP 4', price: 4000, days: 30, perks: ['VIP 4 badge', 'VIP rooms access', 'Priority mic'] },
  { tier: 'vip5', name: 'VIP 5', price: 8000, days: 30, perks: ['VIP 5 badge', 'VIP rooms access', 'Priority mic', 'Special emoji'] },
  { tier: 'vip6', name: 'VIP 6', price: 16000, days: 30, perks: ['VIP 6 badge', 'VIP rooms access', 'Priority mic', 'Special emoji', 'Gold frame'] },
  { tier: 'vip7', name: 'VIP 7', price: 32000, days: 30, perks: ['VIP 7 badge (highest)', 'VIP rooms access', 'Priority mic', 'Special emoji', 'Gold frame', 'Top of room list'] },
];

export const COIN_PACKS: { id: string; coins: number; price: string }[] = [];
