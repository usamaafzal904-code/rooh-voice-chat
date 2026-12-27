export type Profile = {
  id: string;
  name: string;
  email: string;
  /** Phone number for phone-OTP accounts */
  phone?: string;
  bio: string;
  /** Local photo URI or Cloud Storage download URL */
  avatar?: string;
  /** 0 = not VIP, 1..8 = VIP tier */
  vipLevel: number;
  /** VIP expiry, ISO date string or '' */
  vipUntil: string;
  /** Wealth level shown next to the name */
  wealthLevel: number;
  /** True when the email was verified (Firebase) or the local account was confirmed */
  verified: boolean;
  createdAt: string;
};

export type Tx = {
  id: string;
  kind: 'coin_in' | 'coin_out' | 'gift_sent' | 'gift_received' | 'vip' | 'daily';
  title: string;
  amount: number;
  at: string;
};

export type Wallet = {
  coins: number;
  diamonds: number;
  charm: number;
  tx: Tx[];
  /** Codes already redeemed, so a code can only be used once on this phone */
  usedCodes: string[];
  lastDailyAt: string;
};

export type Seat = {
  index: number;
  userId: string | null;
  name: string;
  muted: boolean;
};

export type Room = {
  id: string;
  name: string;
  topic: string;
  country: string;
  hostName: string;
  hostId: string;
  listeners: number;
  seats: Seat[];
  /** true for rooms the user created on this phone */
  mine?: boolean;
};

export type ChatMessage = {
  id: string;
  roomId: string;
  author: string;
  text: string;
  at: string;
  system?: boolean;
};

export type GiftLog = {
  id: string;
  giftId: string;
  giftName: string;
  emoji: string;
  price: number;
  toName: string;
  roomId: string;
  at: string;
};

export type Agent = {
  id: string;
  name: string;
  city: string;
  whatsapp: string;
  hours: string;
  rating: number;
};
