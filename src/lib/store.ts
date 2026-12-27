import { usePersistentState } from '@/hooks/use-persistent-state';

import { SEED_NOTIFICATIONS } from './seed';
import type { LedgerEntry, Notification, Order, Profile } from './types';

export const DEFAULT_PROFILE: Profile = {
  name: 'Rooh User',
  userId: '10023712',
  level: 5,
  vip: 1,
  bio: 'Voice chat lover 🎙️',
};

export function useCoins() {
  return usePersistentState<number>('coins', 500);
}

export function useProfile() {
  return usePersistentState<Profile>('profile', DEFAULT_PROFILE);
}

export function useOrders() {
  return usePersistentState<Order[]>('orders', []);
}

export function useLedger() {
  return usePersistentState<LedgerEntry[]>('ledger', []);
}

export function useNotifications() {
  return usePersistentState<Notification[]>('notifications', SEED_NOTIFICATIONS);
}

export function useJoinedRooms() {
  return usePersistentState<string[]>('joinedRooms', []);
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
}

export function formatCoins(n: number): string {
  return n.toLocaleString('en-US');
}

export function timeAgo(at: number): string {
  const mins = Math.max(1, Math.floor((Date.now() - at) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}
