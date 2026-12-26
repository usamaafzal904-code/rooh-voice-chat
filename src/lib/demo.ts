import { vipLevel } from './format';
import type { User } from './types';

/** Demo account rules: 9,000,000 coins on every daily login, VIP 3 on Day 3. */
export const DAILY_REWARD = 9_000_000;
export const DAY3_VIP_TIER = 'vip3' as const;
/** User-approved demo entitlement: VIP 3 lasts three days. */
export const DAY3_VIP_DAYS = 3;
export const STREAK_CYCLE = 7;

export type DailyState = { lastClaimDate: string | null; streak: number };

export function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function yesterdayKey(now: Date): string {
  const d = new Date(now);
  d.setDate(d.getDate() - 1);
  return dateKey(d);
}

/** The day number (1..7) the next claim lands on. */
export function nextStreakDay(daily: DailyState, now: Date): number {
  if (daily.lastClaimDate === dateKey(now)) return daily.streak;
  if (daily.lastClaimDate === yesterdayKey(now)) return (daily.streak % STREAK_CYCLE) + 1;
  return 1;
}

/** Drops an expired VIP tier back to 'none'. */
export function normalizeVip(user: User, now: Date = new Date()): User {
  if (user.vipTier === 'none' || !user.vipUntil) return user;
  if (new Date(user.vipUntil).getTime() > now.getTime()) return user;
  return { ...user, vipTier: 'none', vipUntil: null };
}

/**
 * Applies one daily login: +9,000,000 coins, and on Day 3 of the streak VIP 3
 * for three days (never downgrading a higher tier). Returns the same objects when
 * the day was already claimed, so callers can skip writing.
 */
export function applyDailyLogin(
  user: User,
  daily: DailyState,
  now: Date = new Date(),
): { user: User; daily: DailyState; granted: boolean; day: number } {
  const today = dateKey(now);
  if (daily.lastClaimDate === today) {
    return { user, daily, granted: false, day: daily.streak };
  }
  const day = nextStreakDay(daily, now);
  const nextDaily: DailyState = { lastClaimDate: today, streak: day };

  let nextUser: User = { ...user, coins: user.coins + DAILY_REWARD };
  if (day === 3 && vipLevel(user.vipTier) < vipLevel(DAY3_VIP_TIER)) {
    nextUser = {
      ...nextUser,
      vipTier: DAY3_VIP_TIER,
      vipUntil: new Date(now.getTime() + DAY3_VIP_DAYS * 86400000).toISOString(),
    };
  }
  return { user: nextUser, daily: nextDaily, granted: true, day };
}
