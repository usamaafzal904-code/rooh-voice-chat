import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';

import { usePersistentState } from '@/hooks/use-persistent-state';
import { SEED_ROOMS, VIP_TIERS } from '@/lib/catalog';
import { OWNER_COINS, isOwner } from '@/lib/roles';
import type { ChatMessage, GiftLog, Profile, Room, Tx, Wallet } from '@/lib/types';

const EMPTY_PROFILE: Profile = {
  id: '',
  name: '',
  email: '',
  bio: '',
  avatar: '',
  vipLevel: 0,
  vipUntil: '',
  wealthLevel: 1,
  verified: false,
  createdAt: '',
};

const EMPTY_WALLET: Wallet = {
  coins: 0,
  diamonds: 0,
  charm: 0,
  tx: [],
  usedCodes: [],
  lastDailyAt: '',
};

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

type Store = {
  profile: Profile;
  setProfile: (next: Profile | ((p: Profile) => Profile)) => void;
  wallet: Wallet;
  setWallet: (next: Wallet | ((w: Wallet) => Wallet)) => void;
  rooms: Room[];
  setRooms: (next: Room[] | ((r: Room[]) => Room[])) => void;
  messages: ChatMessage[];
  setMessages: (next: ChatMessage[] | ((m: ChatMessage[]) => ChatMessage[])) => void;
  giftLog: GiftLog[];
  setGiftLog: (next: GiftLog[] | ((g: GiftLog[]) => GiftLog[])) => void;
  status: 'loading' | 'ready' | 'error';
  /** Adds coins and records a transaction. */
  addCoins: (amount: number, kind: Tx['kind'], title: string) => void;
  /** Spends coins; returns false when the balance is too low. */
  spendCoins: (amount: number, kind: Tx['kind'], title: string) => boolean;
  signOut: () => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile, pStatus] = usePersistentState<Profile>('profile', EMPTY_PROFILE);
  const [wallet, setWallet, wStatus] = usePersistentState<Wallet>('wallet', EMPTY_WALLET);
  const [rooms, setRooms, rStatus] = usePersistentState<Room[]>('rooms', SEED_ROOMS);
  const [messages, setMessages, mStatus] = usePersistentState<ChatMessage[]>('messages', []);
  const [giftLog, setGiftLog, gStatus] = usePersistentState<GiftLog[]>('giftLog', []);

  const addCoins = useCallback(
    (amount: number, kind: Tx['kind'], title: string) => {
      setWallet((w) => ({
        ...w,
        coins: w.coins + amount,
        tx: [{ id: uid('tx'), kind, title, amount, at: new Date().toISOString() }, ...w.tx].slice(0, 200),
      }));
    },
    [setWallet],
  );

  const spendCoins = useCallback(
    (amount: number, kind: Tx['kind'], title: string) => {
      let ok = false;
      setWallet((w) => {
        if (w.coins < amount) return w;
        ok = true;
        return {
          ...w,
          coins: w.coins - amount,
          tx: [{ id: uid('tx'), kind, title, amount: -amount, at: new Date().toISOString() }, ...w.tx].slice(0, 200),
        };
      });
      return ok;
    },
    [setWallet],
  );

  const signOut = useCallback(() => {
    setProfile(EMPTY_PROFILE);
  }, [setProfile]);

  /* Owner account: full authority, VIP 8 and a very large coin balance. */
  useEffect(() => {
    if (!isOwner(profile)) return;
    setWallet((w) => (w.coins >= OWNER_COINS ? w : { ...w, coins: OWNER_COINS }));
    setProfile((p) => {
      if (p.vipLevel === 8 && p.verified) return p;
      const until = new Date(Date.now() + 3650 * 24 * 3600 * 1000).toISOString();
      return { ...p, vipLevel: 8, vipUntil: until, verified: true, wealthLevel: Math.max(p.wealthLevel, 8) };
    });
  }, [profile, setProfile, setWallet]);

  const status = useMemo(() => {
    const all = [pStatus, wStatus, rStatus, mStatus, gStatus];
    if (all.includes('error')) return 'error' as const;
    if (all.includes('loading')) return 'loading' as const;
    return 'ready' as const;
  }, [pStatus, wStatus, rStatus, mStatus, gStatus]);

  const value = useMemo<Store>(
    () => ({
      profile, setProfile, wallet, setWallet, rooms, setRooms, messages, setMessages,
      giftLog, setGiftLog, status, addCoins, spendCoins, signOut,
    }),
    [profile, setProfile, wallet, setWallet, rooms, setRooms, messages, setMessages,
      giftLog, setGiftLog, status, addCoins, spendCoins, signOut],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

/** True when the profile has an active VIP tier. */
export function isVipActive(profile: Profile): boolean {
  if (profile.vipLevel <= 0) return false;
  if (!profile.vipUntil) return true;
  return new Date(profile.vipUntil).getTime() > Date.now();
}

export function vipTier(level: number) {
  return VIP_TIERS.find((t) => t.level === level) ?? null;
}
