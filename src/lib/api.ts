import AsyncStorage from '@react-native-async-storage/async-storage';

import { getApiUrl } from './server';

const TOKEN_KEY = 'rooh:token';

let token: string | null = null;

export async function loadToken(): Promise<string | null> {
  if (token) return token;
  token = await AsyncStorage.getItem(TOKEN_KEY);
  return token;
}

export async function setToken(next: string | null): Promise<void> {
  token = next;
  if (next) await AsyncStorage.setItem(TOKEN_KEY, next);
  else await AsyncStorage.removeItem(TOKEN_KEY);
}

export function getToken(): string | null {
  return token;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const base = getApiUrl();
  if (!base) {
    throw new ApiError('Backend address set nahi hai. Login screen par server address likhein.', 0);
  }
  const res = await fetch(`${base}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new ApiError(data?.error || `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
};

export type User = {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'agent' | 'admin';
  coins: number;
  level: number;
  vip: number;
  bio: string;
  inviteCode: string;
  invitedBy: string | null;
  createdAt: number;
  agent: AgentProfile | null;
};

export type AgentProfile = {
  city: string;
  rate: number;
  paymentName: string;
  jazzcash: string;
  easypaisa: string;
  online: boolean;
  rating: number;
  orders: number;
};

export type Agent = {
  id: string;
  name: string;
  city: string;
  rate: number;
  paymentName: string;
  jazzcash: string;
  easypaisa: string;
  online: boolean;
  rating: number;
  orders: number;
};

export type Seat = {
  index: number;
  userId: string | null;
  name: string | null;
  level: number;
  muted: boolean;
  isHost: boolean;
};

export type Room = {
  id: string;
  title: string;
  category: string;
  country: string;
  tag: string | null;
  colors: [string, string];
  hostId: string;
  hostName: string;
  listeners: number;
  seats: Seat[];
  createdAt: number;
};

export type ChatMessage = {
  id: string;
  roomId: string;
  userId: string;
  name: string;
  text: string;
  kind: 'chat' | 'gift' | 'system';
  gift?: { id: string; name: string; emoji: string; price: number };
  toUserId?: string | null;
  at: number;
};

export type Order = {
  id: string;
  userId: string;
  userName: string;
  agentId: string;
  agentName: string;
  coins: number;
  price: number;
  tid: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt: number;
  decidedAt: number | null;
};

export type LedgerEntry = {
  id: string;
  type: 'in' | 'out';
  amount: number;
  note: string;
  at: number;
};

export type Notification = {
  id: string;
  kind: 'system' | 'reward' | 'family' | 'order';
  title: string;
  body: string;
  at: number;
  read: boolean;
};
