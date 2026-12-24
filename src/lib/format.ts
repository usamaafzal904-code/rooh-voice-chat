export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function formatCoins(n: number): string {
  return n.toLocaleString('en-US');
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'abhi';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export function daysLeft(iso: string | null): number {
  if (!iso) return 0;
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86400000));
}

export const VIP_LABEL: Record<string, string> = {
  none: 'Free',
  vip1: 'VIP 1',
  vip2: 'VIP 2',
  vip3: 'VIP 3',
  vip4: 'VIP 4',
  vip5: 'VIP 5',
  vip6: 'VIP 6',
  vip7: 'VIP 7',
};

/** Numeric level of a VIP tier: 0 for free, 1..7 for VIP 1..7. */
export function vipLevel(tier: string): number {
  if (!tier || tier === 'none') return 0;
  const n = Number(tier.replace('vip', ''));
  return Number.isFinite(n) ? n : 0;
}
