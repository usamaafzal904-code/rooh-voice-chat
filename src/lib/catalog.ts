import type { Agent, Room } from './types';

/** 1 US dollar = 3,000,000 Rooh coins. */
export const COINS_PER_USD = 3_000_000;

export function usdToCoins(usd: number): number {
  return Math.round(usd * COINS_PER_USD);
}

export function formatCoins(n: number): string {
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}M`;
  }
  if (n >= 1_000) return `${(n / 1_000).toFixed(n % 1000 === 0 ? 0 : 1)}K`;
  return String(n);
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}

export type Gift = {
  id: string;
  name: string;
  emoji: string;
  price: number;
  /** charm points the receiver gets */
  charm: number;
};

export const GIFTS: Gift[] = [
  { id: 'rose', name: 'Rose', emoji: '🌹', price: 30_000, charm: 10 },
  { id: 'heart', name: 'Love Heart', emoji: '💖', price: 90_000, charm: 30 },
  { id: 'kiss', name: 'Sweet Kiss', emoji: '💋', price: 180_000, charm: 60 },
  { id: 'cake', name: 'Birthday Cake', emoji: '🎂', price: 360_000, charm: 120 },
  { id: 'crown', name: 'Golden Crown', emoji: '👑', price: 630_000, charm: 210 },
  { id: 'crystal', name: 'Ocean Crystal Ball', emoji: '🔮', price: 900_000, charm: 300 },
  { id: 'letter', name: 'Cherished Letter', emoji: '💌', price: 1_620_000, charm: 540 },
  { id: 'soup', name: 'Tom Yum Soup', emoji: '🍜', price: 1_500_000, charm: 500 },
  { id: 'water', name: 'Bond of Water', emoji: '💧', price: 2_160_000, charm: 720 },
  { id: 'truck', name: 'Luxury Truck', emoji: '🚚', price: 9_000_000, charm: 3000 },
  { id: 'rolls', name: 'Rolls-Royce', emoji: '🚗', price: 9_000_000, charm: 3000 },
  { id: 'plane', name: 'Luxury Airplane', emoji: '✈️', price: 18_000_000, charm: 6000 },
  { id: 'yacht', name: 'Royal Yacht', emoji: '🛥️', price: 27_000_000, charm: 9000 },
  { id: 'castle', name: 'Dream Castle', emoji: '🏰', price: 45_000_000, charm: 15000 },
];

export type VipTier = {
  level: number;
  name: string;
  /** price in USD for 30 days */
  usd: number;
  /** daily sign-in coins */
  dailyCoins: number;
  /** extra % on gifts received */
  bonusPct: number;
  perks: string[];
};

export const VIP_TIERS: VipTier[] = [
  { level: 1, name: 'VIP 1', usd: 15, dailyCoins: 9_000, bonusPct: 0, perks: ['VIP badge', 'Basic noble profile identity', 'VIP 1 sign-in reward'] },
  { level: 2, name: 'VIP 2', usd: 50, dailyCoins: 18_000, bonusPct: 5, perks: ['VIP 2 badge', 'Profile decoration', '5% experience acceleration'] },
  { level: 3, name: 'VIP 3', usd: 99.99, dailyCoins: 30_000, bonusPct: 10, perks: ['VIP 3 noble identity', 'Special profile effects', '10% experience acceleration'] },
  { level: 4, name: 'VIP 4', usd: 300, dailyCoins: 90_000, bonusPct: 10, perks: ['VIP 4 badge', 'Experience Card-4 privilege', '10% experience acceleration'] },
  { level: 5, name: 'VIP 5', usd: 700, dailyCoins: 1_566_000, bonusPct: 15, perks: ['VIP 5 noble identity', 'Exclusive entrance and profile effects', '15% experience acceleration'] },
  { level: 6, name: 'VIP 6', usd: 1_500, dailyCoins: 3_375_000, bonusPct: 15, perks: ['VIP 6 badge', 'Premium profile frame', '15% experience acceleration'] },
  { level: 7, name: 'VIP 7', usd: 3_000, dailyCoins: 6_750_000, bonusPct: 20, perks: ['VIP 7 noble identity', 'Elite entrance effect', '20% experience acceleration'] },
  { level: 8, name: 'VIP 8', usd: 5_000, dailyCoins: 10_800_000, bonusPct: 20, perks: ['VIP 8 noble identity', 'Top-tier profile and entrance effects', '20% experience acceleration'] },
];

/** Offline coin agents — the user pays an agent and the agent gives a redeem code. */
export const AGENTS: Agent[] = [
  { id: 'a1', name: 'Rooh Coins Agent — Usama', city: 'Lahore', whatsapp: '+92 300 0000000', hours: '10:00 – 23:00', rating: 4.9 },
  { id: 'a2', name: 'Rooh Coins Agent — Hamza', city: 'Karachi', whatsapp: '+92 300 0000001', hours: '11:00 – 22:00', rating: 4.8 },
  { id: 'a3', name: 'Rooh Coins Agent — Ayesha', city: 'Islamabad', whatsapp: '+92 300 0000002', hours: '12:00 – 00:00', rating: 4.7 },
];

/** Coin packages the agent sells. Price is in USD; coins follow 1 USD = 3M. */
export const COIN_PACKAGES = [
  { id: 'p1', usd: 1, bonusPct: 0 },
  { id: 'p2', usd: 5, bonusPct: 5 },
  { id: 'p3', usd: 10, bonusPct: 10 },
  { id: 'p4', usd: 30, bonusPct: 15 },
  { id: 'p5', usd: 50, bonusPct: 20 },
  { id: 'p6', usd: 100, bonusPct: 25 },
];

export function packageCoins(usd: number, bonusPct: number): number {
  return Math.round(usdToCoins(usd) * (1 + bonusPct / 100));
}

const seedNames = [
  'Ayesha', 'Bilal', 'Sana', 'Hamza', 'Zara', 'Usman', 'Mahnoor', 'Ali',
  'Fatima', 'Danish', 'Hira', 'Saad', 'Noor', 'Tariq', 'Iqra', 'Rehan',
];

function makeSeats(hostName: string, hostId: string, filled: number, offset: number) {
  return Array.from({ length: 8 }, (_, i) => {
    if (i === 0) return { index: 0, userId: hostId, name: hostName, muted: false };
    if (i <= filled) {
      return {
        index: i,
        userId: `u${offset + i}`,
        name: seedNames[(offset + i) % seedNames.length],
        muted: i % 3 === 0,
      };
    }
    return { index: i, userId: null, name: '', muted: false };
  });
}

export const SEED_ROOMS: Room[] = [
  {
    id: 'r1', name: 'Pak Official CS Room', topic: 'Late night talks & music', country: 'Pakistan',
    hostName: 'Ayesha', hostId: 'u1', listeners: 1284, seats: makeSeats('Ayesha', 'u1', 5, 1),
  },
  {
    id: 'r2', name: 'Chill Hangout', topic: 'Come and chill with friends', country: 'Pakistan',
    hostName: 'Bilal', hostId: 'u2', listeners: 642, seats: makeSeats('Bilal', 'u2', 3, 4),
  },
  {
    id: 'r3', name: 'Merry Christmas Party', topic: 'Festive songs and games', country: 'Global',
    hostName: 'Sana', hostId: 'u3', listeners: 2310, seats: makeSeats('Sana', 'u3', 6, 7),
  },
  {
    id: 'r4', name: 'Sing With Me 🎤', topic: 'Open mic night', country: 'India',
    hostName: 'Hamza', hostId: 'u4', listeners: 415, seats: makeSeats('Hamza', 'u4', 2, 10),
  },
  {
    id: 'r5', name: 'Family Night', topic: 'Family members only', country: 'Pakistan',
    hostName: 'Zara', hostId: 'u5', listeners: 890, seats: makeSeats('Zara', 'u5', 4, 13),
  },
  {
    id: 'r6', name: 'Lucky Draw Room', topic: 'Win coins every hour', country: 'Global',
    hostName: 'Usman', hostId: 'u6', listeners: 1560, seats: makeSeats('Usman', 'u6', 5, 16),
  },
];

export const ROOM_THEMES = ['Default', 'Space Exploration', 'Let’s Party', 'Birthday Party', 'Merry Christmas'];
