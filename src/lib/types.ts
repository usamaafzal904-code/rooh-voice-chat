export type VipTier = 'none' | 'vip1' | 'vip2' | 'vip3' | 'vip4' | 'vip5' | 'vip6' | 'vip7';

export const VIP_TIERS: VipTier[] = ['none', 'vip1', 'vip2', 'vip3', 'vip4', 'vip5', 'vip6', 'vip7'];

export type User = {
  id: string;
  name: string;
  emoji: string;
  coins: number;
  vipTier: VipTier;
  vipUntil: string | null;
  isAdmin: boolean;
  joinedAt: string;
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
};

export type TxKind = 'topup' | 'gift' | 'admin' | 'vip';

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
