import type { Room, User, VipPlan } from './types';

export const DEFAULT_ME: User = {
  id: 'me',
  name: 'ROOH User',
  emoji: '🐱',
  coins: 500,
  vipTier: 'none',
  vipUntil: null,
  isAdmin: true,
  joinedAt: new Date().toISOString(),
};

export const SEED_ROOMS: Room[] = [
  {
    id: 'r1',
    name: 'Pink Lounge',
    topic: 'Open mic — sab aa jao, gupshup karte hain',
    hostName: 'Ayesha',
    listeners: 42,
    vipOnly: false,
    coinPerMin: 0,
    isLive: true,
  },
  {
    id: 'r2',
    name: 'Late Night Chill',
    topic: 'Raat ke 2 baje wali baatein 🌙',
    hostName: 'Bilal',
    listeners: 18,
    vipOnly: false,
    coinPerMin: 0,
    isLive: true,
  },
  {
    id: 'r3',
    name: 'VIP Gold Room',
    topic: 'Sirf Gold aur Diamond members ke liye',
    hostName: 'Hina',
    listeners: 9,
    vipOnly: true,
    coinPerMin: 5,
    isLive: true,
  },
  {
    id: 'r4',
    name: 'Music & Mic',
    topic: 'Gaana bajao, mic pakro',
    hostName: 'Zain',
    listeners: 0,
    vipOnly: false,
    coinPerMin: 0,
    isLive: false,
  },
];

export const SEED_USERS: User[] = [
  {
    id: 'u1',
    name: 'Ayesha',
    emoji: '🌸',
    coins: 1200,
    vipTier: 'gold',
    vipUntil: null,
    isAdmin: false,
    joinedAt: new Date().toISOString(),
  },
  {
    id: 'u2',
    name: 'Bilal',
    emoji: '🎧',
    coins: 340,
    vipTier: 'none',
    vipUntil: null,
    isAdmin: false,
    joinedAt: new Date().toISOString(),
  },
  {
    id: 'u3',
    name: 'Hina',
    emoji: '💎',
    coins: 5000,
    vipTier: 'diamond',
    vipUntil: null,
    isAdmin: false,
    joinedAt: new Date().toISOString(),
  },
];

export const VIP_PLANS: VipPlan[] = [
  {
    tier: 'silver',
    name: 'Silver',
    price: 500,
    days: 30,
    perks: ['VIP badge', 'Room mein pehle seat', 'Roz 20 bonus coins'],
  },
  {
    tier: 'gold',
    name: 'Gold',
    price: 1500,
    days: 30,
    perks: ['Gold badge', 'VIP rooms access', 'Roz 60 bonus coins', 'Colored naam'],
  },
  {
    tier: 'diamond',
    name: 'Diamond',
    price: 4000,
    days: 30,
    perks: ['Diamond badge', 'Sab rooms access', 'Roz 200 bonus coins', 'Apna room banao'],
  },
];

export const COIN_PACKS = [
  { id: 'p1', coins: 100, price: 'Rs 100' },
  { id: 'p2', coins: 550, price: 'Rs 500' },
  { id: 'p3', coins: 1200, price: 'Rs 1000' },
  { id: 'p4', coins: 3000, price: 'Rs 2500' },
];
