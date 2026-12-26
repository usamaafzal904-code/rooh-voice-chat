import type { Auth, Game, Gift, ProgressTask, Room, Task, User, VipPlan } from './types';

export const DEFAULT_ME: User = {
  id: 'me',
  uid: '10021807',
  name: 'ROOH Demo User',
  emoji: '🐱',
  coins: 0,
  vipTier: 'none',
  vipUntil: null,
  isAdmin: false,
  joinedAt: new Date().toISOString(),
  charm: 0,
  fans: 0,
  following: 0,
};

export const DEFAULT_AUTH: Auth = {
  loggedIn: false,
  method: null,
  phone: null,
  name: '',
  at: null,
  email: null,
  uid: null,
  roomId: null,
};

export const SEED_ROOMS: Room[] = [
  { id: 'r1', roomNo: '10014225', name: 'PK Official CS Room', topic: 'PK CS · sab aa jao', hostName: 'Kayla', listeners: 42, vipOnly: false, coinPerMin: 0, isLive: true, target: 5_000_000, targetProgress: 1_250_000, targetReward: 500_000, micCount: 8, mode: 'friends', theme: 'default' },
  { id: 'r2', roomNo: '10021807', name: 'سرکودها باؤس', topic: 'Raat ke 2 baje wali baatein 🌙', hostName: 'Bilal', listeners: 18, vipOnly: false, coinPerMin: 0, isLive: true, target: 3_000_000, targetProgress: 900_000, targetReward: 300_000, micCount: 20, mode: 'event', theme: 'default' },
  { id: 'r3', roomNo: '10030112', name: 'VIP Gold Room', topic: 'Sirf VIP members ke liye', hostName: 'Hina', listeners: 9, vipOnly: true, coinPerMin: 0, isLive: true, target: 9_000_000, targetProgress: 0, targetReward: 1_000_000, micCount: 10, mode: 'friends', theme: 'halloween' },
  { id: 'r4', roomNo: '10040551', name: 'Music & Mic', topic: 'Gaana bajao, mic pakro', hostName: 'Zain', listeners: 0, vipOnly: false, coinPerMin: 0, isLive: false, target: 2_000_000, targetProgress: 0, targetReward: 200_000, micCount: 8, mode: 'friends', theme: 'default' },
];

export const SEED_USERS: User[] = [
  { id: 'u1', uid: '10014225', name: 'Ayesha', emoji: '🌸', coins: 1200, vipTier: 'vip2', vipUntil: null, isAdmin: false, joinedAt: new Date().toISOString(), charm: 273_700_000, fans: 1200, following: 34 },
  { id: 'u2', uid: '10021808', name: 'Bilal', emoji: '🎧', coins: 340, vipTier: 'none', vipUntil: null, isAdmin: false, joinedAt: new Date().toISOString(), charm: 12_000, fans: 90, following: 12 },
  { id: 'u3', uid: '10030112', name: 'Hina', emoji: '💎', coins: 5000, vipTier: 'vip3', vipUntil: null, isAdmin: false, joinedAt: new Date().toISOString(), charm: 88_000, fans: 400, following: 20 },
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

/** Gifts you can send in a room. Sending one adds to the room's gift target. */
export const GIFTS: Gift[] = [
  { id: 'g1', name: 'Rose', emoji: '🌹', price: 1_000, charm: 10 },
  { id: 'g2', name: 'Kiss', emoji: '💋', price: 5_000, charm: 50 },
  { id: 'g3', name: 'Heart', emoji: '💖', price: 20_000, charm: 200 },
  { id: 'g4', name: 'Crown', emoji: '👑', price: 100_000, charm: 1_000 },
  { id: 'g5', name: 'Sports Car', emoji: '🏎️', price: 500_000, charm: 5_000 },
  { id: 'g6', name: 'Yacht', emoji: '🛥️', price: 2_000_000, charm: 20_000 },
  { id: 'g7', name: 'Castle', emoji: '🏰', price: 9_000_000, charm: 90_000 },
];

/** Mini games: pay the entry, win entry × multiplier. */
export const GAMES: Game[] = [
  { id: 'gm1', name: 'Lucky Spin', emoji: '🎡', entry: 100_000, multiplier: 2, desc: 'Entry 100K · jeeto 200K' },
  { id: 'gm2', name: 'Lucky Key', emoji: '🔑', entry: 500_000, multiplier: 3, desc: 'Entry 500K · jeeto 1.5M' },
  { id: 'gm3', name: 'Mystery Box', emoji: '🎁', entry: 1_000_000, multiplier: 5, desc: 'Entry 1M · jeeto 5M' },
  { id: 'gm4', name: 'Dice Duel', emoji: '🎲', entry: 2_000_000, multiplier: 2, desc: 'Entry 2M · jeeto 4M' },
];

/** Game Center (the room's game sheet, like the reference app). */
export const GAME_CENTER: { id: string; name: string; emoji: string; entry: number; multiplier: number }[] = [
  { id: 'gc1', name: 'TeenPatti', emoji: '🃏', entry: 30_000, multiplier: 2 },
  { id: 'gc2', name: 'Lion Greedy', emoji: '🦁', entry: 90_000, multiplier: 3 },
  { id: 'gc3', name: 'GreedyBaby', emoji: '🐯', entry: 300_000, multiplier: 2 },
  { id: 'gc4', name: 'DragonTiger', emoji: '🐉', entry: 900_000, multiplier: 2 },
  { id: 'gc5', name: 'CrashRocket', emoji: '🚀', entry: 3_000_000, multiplier: 3 },
  { id: 'gc6', name: 'SuperAce', emoji: '♠️', entry: 6_000_000, multiplier: 2 },
  { id: 'gc7', name: 'Tarot', emoji: '🔮', entry: 15_000_000, multiplier: 2 },
  { id: 'gc8', name: 'Roulette', emoji: '🎯', entry: 1_000_000, multiplier: 2 },
];

/** Tasks: complete to earn coins. */
export const TASKS: Task[] = [
  { id: 't1', title: 'Room join karein', detail: 'Kisi bhi live room mein jayein', reward: 200_000, emoji: '🚪' },
  { id: 't2', title: 'Room chat karein', detail: 'Room mein ek message bhejein', reward: 300_000, emoji: '💬' },
  { id: 't3', title: 'Gift bhejein', detail: 'Kisi room mein ek gift bhejein', reward: 500_000, emoji: '🎁' },
  { id: 't4', title: 'Game khelein', detail: 'Koi ek mini game khelein', reward: 400_000, emoji: '🎮' },
  { id: 't5', title: 'Profile set karein', detail: 'Apna naam aur emoji badlein', reward: 300_000, emoji: '👤' },
  { id: 't6', title: 'Theme badlein', detail: 'Profile se naya theme chunein', reward: 200_000, emoji: '🎨' },
];

/** Saaky-style daily tasks with progress counters (Personal + Roomowner tabs). */
export const PROGRESS_TASKS: ProgressTask[] = [
  { id: 'p1', title: 'Room mein 10 minute active rahein', target: 10, reward: 162_000, emoji: '⏱️', group: 'personal' },
  { id: 'p2', title: 'Room mein 30 minute active rahein', target: 30, reward: 405_000, emoji: '⏱️', group: 'personal' },
  { id: 'p3', title: 'Mic par 5 minute baat karein', target: 5, reward: 162_000, emoji: '🎤', group: 'personal' },
  { id: 'p4', title: 'Mic par 15 minute baat karein', target: 15, reward: 405_000, emoji: '🎤', group: 'personal' },
  { id: 'p5', title: '2 logon ko gift bhejein', target: 2, reward: 162_000, emoji: '🎁', group: 'personal' },
  { id: 'p6', title: '5 logon ko gift bhejein', target: 5, reward: 405_000, emoji: '🎁', group: 'personal' },
  { id: 'p7', title: 'Game khelein', target: 1, reward: 162_000, emoji: '🎮', group: 'personal' },
  { id: 'o1', title: 'Ek convene (room event) chalayein', target: 1, reward: 162_000, emoji: '📣', group: 'owner' },
  { id: 'o2', title: 'Room activity post karein', target: 1, reward: 162_000, emoji: '📝', group: 'owner' },
  { id: 'o3', title: 'Room ek baar share karein', target: 1, reward: 162_000, emoji: '🔗', group: 'owner' },
  { id: 'o4', title: '3 log room mein invite karein', target: 3, reward: 162_000, emoji: '👥', group: 'owner' },
  { id: 'o5', title: 'Room mein 3 mic users rakhein', target: 3, reward: 162_000, emoji: '🎙️', group: 'owner' },
  { id: 'o6', title: 'Room mein 6 mic users rakhein', target: 6, reward: 405_000, emoji: '🎙️', group: 'owner' },
  { id: 'o7', title: 'Room mein 2 gift dene wale users', target: 2, reward: 162_000, emoji: '🎁', group: 'owner' },
];

/** Room themes shown in the room's "Room theme" sheet. */
export const ROOM_THEMES: { id: string; name: string; emoji: string; price: string }[] = [
  { id: 'default', name: 'Default theme', emoji: '🕌', price: 'Free' },
  { id: 'halloween', name: 'Halloween', emoji: '🎃', price: '15,000,000 / 7 days' },
  { id: 'stargirl', name: 'Star Girl', emoji: '⭐', price: '15,000,000 / 7 days' },
  { id: 'knight', name: 'Knight-errant', emoji: '⚔️', price: '15,000,000 / 7 days' },
];

/** Mic seat counts offered when creating a room. */
export const MIC_COUNTS = [8, 10, 12, 15, 16, 20];
