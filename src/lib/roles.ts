import type { Profile } from '@/lib/types';

/** The app owner — full authority and a very large coin balance. */
export const OWNER_EMAIL = 'usama.afzal.904@gmail.com';

/** Coin balance the owner account starts with (4 quadrillion, safe integer). */
export const OWNER_COINS = 4_000_000_000_000_000;

/**
 * Official Rooh managers. These accounts get the blue verified tick and their
 * role label. Add or change the emails here to match the real manager accounts.
 */
export const OFFICIAL_ROLES: Record<string, string> = {
  'country@roohvoicechat.com': 'Country Manager',
  'asia@roohvoicechat.com': 'Asia Manager',
  'superadmin@roohvoicechat.com': 'Super Admin',
  'cs@roohvoicechat.com': 'CS',
  'bd@roohvoicechat.com': 'BD',
};

export type RoleInfo = {
  /** 'owner' | 'official' | '' */
  kind: 'owner' | 'official' | '';
  label: string;
  /** Blue verified tick */
  verified: boolean;
};

export function roleOf(profile: Pick<Profile, 'email'> | null | undefined): RoleInfo {
  const email = (profile?.email ?? '').trim().toLowerCase();
  if (email && email === OWNER_EMAIL) {
    return { kind: 'owner', label: 'Owner', verified: true };
  }
  if (email && OFFICIAL_ROLES[email]) {
    return { kind: 'official', label: OFFICIAL_ROLES[email], verified: true };
  }
  return { kind: '', label: '', verified: false };
}

export function isOwner(profile: Pick<Profile, 'email'> | null | undefined): boolean {
  return roleOf(profile).kind === 'owner';
}

export function isOfficial(profile: Pick<Profile, 'email'> | null | undefined): boolean {
  return roleOf(profile).kind === 'official';
}

export function roleLabel(profile: Pick<Profile, 'email'> | null | undefined): string {
  return roleOf(profile).label;
}
