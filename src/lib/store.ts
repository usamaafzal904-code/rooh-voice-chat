/** Small formatting helpers shared by the screens. */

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
