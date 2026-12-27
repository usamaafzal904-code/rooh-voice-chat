export type Seat = {
  index: number;
  name: string | null;
  level?: number;
  muted?: boolean;
  isHost?: boolean;
};

export type Room = {
  id: string;
  title: string;
  hostName: string;
  category: string;
  country: string;
  listeners: number;
  seats: Seat[];
  tag?: string;
  colors: [string, string];
  minLevel?: number;
};

export type Agent = {
  id: string;
  name: string;
  city: string;
  /** PKR for 1,000 Rooh Coins. */
  rate: number;
  paymentName: string;
  jazzcash: string;
  easypaisa: string;
  online: boolean;
  rating: number;
  orders: number;
};

export type CoinPackage = {
  id: string;
  coins: number;
  price: number;
  bonus: number;
};

export type OrderStatus = 'pending' | 'confirmed' | 'cancelled';

export type Order = {
  id: string;
  agentId: string;
  agentName: string;
  coins: number;
  price: number;
  tid: string;
  status: OrderStatus;
  createdAt: number;
};

export type LedgerEntry = {
  id: string;
  type: 'in' | 'out';
  amount: number;
  note: string;
  at: number;
};

export type Profile = {
  name: string;
  userId: string;
  level: number;
  vip: number;
  bio: string;
};

export type Notification = {
  id: string;
  kind: 'system' | 'reward' | 'family' | 'order';
  title: string;
  body: string;
  at: number;
  read: boolean;
};

export type Gift = {
  id: string;
  name: string;
  emoji: string;
  price: number;
};
