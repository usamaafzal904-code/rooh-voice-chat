import { useEffect, useState } from 'react';
import { api, type CallLog } from '../lib/api';
import { Avatar } from '../components/Avatar';

interface GiftEvent {
  id: number;
  giftName: string;
  giftEmoji: string;
  coins: number;
  createdAt: string;
  from: { id: number; username: string; displayName: string; avatarColor: string };
  to: { id: number; username: string; displayName: string; avatarColor: string };
}

export function Messages() {
  const [calls, setCalls] = useState<CallLog[]>([]);
  const [gifts, setGifts] = useState<GiftEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api<{ calls: CallLog[] }>('/calls/history').catch(() => ({ calls: [] })),
      api<{ gifts: GiftEvent[] }>('/economy/gifts/recent').catch(() => ({ gifts: [] })),
    ])
      .then(([c, g]) => {
        setCalls(c.calls);
        setGifts(g.gifts);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="loading-page"><span className="spinner" /><span>Loading…</span></div>;
  }

  return (
    <div className="page page-narrow">
      <div className="eyebrow">Messages</div>
      <h1 className="page-title">Activity</h1>
      <p className="page-sub">Your recent calls and gifts.</p>

      <h2 className="section-title" style={{ marginTop: 24 }}>📞 Call history</h2>
      <div className="card">
        {calls.length === 0 ? (
          <p className="muted">No calls yet. Join a voice room and tap Call on someone.</p>
        ) : (
          <div className="stack" style={{ gap: 2 }}>
            {calls.map((c) => (
              <div key={c.id} className="member-row">
                <Avatar name={c.peer.displayName} color={c.peer.avatarColor} size="sm" />
                <span className="name">{c.peer.displayName}</span>
                <span className="muted">
                  {c.direction === 'outgoing' ? '↗' : '↙'} {c.status}
                  {c.durationSeconds > 0 ? ` · ${c.durationSeconds}s` : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <h2 className="section-title" style={{ marginTop: 24 }}>🎁 Recent gifts</h2>
      <div className="card">
        {gifts.length === 0 ? (
          <p className="muted">No gifts sent yet.</p>
        ) : (
          <div className="stack" style={{ gap: 2 }}>
            {gifts.map((g) => (
              <div key={g.id} className="member-row">
                <span style={{ fontSize: 20 }}>{g.giftEmoji}</span>
                <span className="name">
                  {g.from.displayName} → {g.to.displayName}
                </span>
                <span className="muted">{g.giftName}</span>
                <span className="coin-plus">🪙 {g.coins.toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
