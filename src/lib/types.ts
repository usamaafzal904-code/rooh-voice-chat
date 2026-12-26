export type VipTier = 'none' | 'vip1' | 'vip2' | 'vip3' | 'vip4' | 'vip5' | 'vip6' | 'vip7';

export const VIP_TIERS: VipTier[] = ['none', 'vip1', 'vip2', 'vip3', 'vip4', 'vip5', 'vip6', 'vip7'];

export type User = {
  id: string;
  /** Numeric Saaky-style user ID shown under the name (e.g. 10021807). */
  uid: string;
  name: string;
  emoji: string;
  coins: number;
  vipTier: VipTier;
  vipUntil: string | null;
  isAdmin: boolean;
  joinedAt: string;
  charm: number;
  fans: number;
  following: number;
};

export type Room = {
  id: string;
  name: string;
  topic: string;
  hostName: string;
  listeners: number;
  vipOnly: boolean;
  coinPerMin: number;
  isLive: boolean;
  /** Room gift target: coins the room is trying to collect. */
  target: number;
  /** Coins collected towards the target so far. */
  targetProgress: number;
  /** Reward the room gets when the target is reached. */
  targetReward: number;
  /** Numeric room ID shown in the room header (e.g. 10021807). */
  roomNo: string;
  /** How many mic seats the room has (8, 10, 12, 15, 16 or 20). */
  micCount: number;
  /** Party mode chosen when the room was created. */
  mode: 'friends' | 'event';
  /** Room theme id. */
  theme: string;
  /** True for the room the user created. */
  mine?: boolean;
};

export type TxKind = 'topup' | 'gift' | 'admin' | 'vip' | 'game' | 'task';

export type Tx = {
  id: string;
  userName: string;
  amount: number;
  kind: TxKind;
  note: string;
  at: string;
};

export type ChatMsg = {
  id: string;
  roomId: string;
  author: string;
  text: string;
  at: string;
};

export type VipPlan = {
  tier: Exclude<VipTier, 'none'>;
  name: string;
  price: number;
  days: number;
  perks: string[];
};

/** A gift that can be sent in a room. */
export type Gift = {
  id: string;
  name: string;
  emoji: string;
  price: number;
  /** Charm points the receiver gets. */
  charm: number;
};

/** A mini game: pay the entry, win entry × multiplier. */
export type Game = {
  id: string;
  name: string;
  emoji: string;
  entry: number;
  multiplier: number;
  desc: string;
};

/** A task that pays coins when completed. */
export type Task = {
  id: string;
  title: string;
  detail: string;
  reward: number;
  emoji: string;
};

/** Login state. The app opens on the login screen until this is set. */
export type Auth = {
  loggedIn: boolean;
  method: 'google' | 'facebook' | 'phone' | null;
  phone: string | null;
  name: string;
  at: string | null;
  /** Email the user registered their ID with. */
  email: string | null;
  /** The numeric ID created for the user. */
  uid: string | null;\n  /** Firebase Authentication UID, set only after SMS OTP is verified. */\n  firebaseUid?: string | null;
  /** The room the user created (null until they create one). */
  roomId: string | null;
};

/** A task with a progress counter (Saaky-style daily tasks). */
export type ProgressTask = {
  id: string;
  title: string;
  target: number;
  reward: number;
  emoji: string;
  /** 'personal' tasks are for everyone, 'owner' tasks are for the room owner. */
  group: 'personal' | 'owner';
};
