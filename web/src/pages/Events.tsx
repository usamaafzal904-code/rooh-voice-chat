import { useCallback, useEffect, useState } from 'react';
import { api, type EconomyOverview } from '../lib/api';
import { useAuth } from '../lib/auth';

export function Events() {
  const { updateUser } = useAuth();
  const [data, setData] = useState<EconomyOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [copied, setCopied] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await api<EconomyOverview>('/economy/overview');
      setData(res);
      updateUser(res.user);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [updateUser, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  async function claimDaily() {
    setBusy(true);
    try {
      const res = await api<{ amount: number; cycleDay: number; cycleComplete: boolean }>('/economy/daily-task', { method: 'POST' });
      showToast(`+${res.amount.toLocaleString()} coins — day ${res.cycleDay}/7${res.cycleComplete ? ' 🎉 cycle complete!' : ''}`);
      await load();
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function copyCode() {
    if (!data?.invite.code) return;
    navigator.clipboard?.writeText(data.invite.code).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  }

  if (loading) {
    return <div className="loading-page"><span className="spinner" /><span>Loading events…</span></div>;
  }
  if (!data) return <div className="page"><div className="form-error">Could not load events</div></div>;

  const { daily, invite } = data;
  const doneDays = daily.cycleDay;

  return (
    <div className="page">
      <div className="eyebrow">Events</div>
      <h1 className="page-title">Daily task &amp; invitations</h1>
      <p className="page-sub">Claim 500,000 coins every day for 7 days, and earn 100,000 coins for each friend you invite.</p>

      <div className="card card-gold" style={{ marginTop: 20 }}>
        <div className="row-between">
          <div>
            <div className="section-title" style={{ marginBottom: 2 }}>🎯 Daily task — 7 day cycle</div>
            <div className="muted">Day {doneDays}/7 · 500,000 coins per day · day 7 bonus +1,000,000</div>
          </div>
          <button className="btn btn-primary" onClick={claimDaily} disabled={!daily.available || busy}>
            {daily.available ? `Claim +${daily.amount.toLocaleString()}` : 'Claimed today ✓'}
          </button>
        </div>
        <div className="day-grid">
          {Array.from({ length: 7 }, (_, i) => {
            const day = i + 1;
            const done = day <= doneDays;
            const today = daily.available && day === doneDays + 1;
            return (
              <div key={day} className={`day-cell ${done ? 'done' : ''} ${today ? 'today' : ''}`}>
                <div className="day-num">DAY {day}</div>
                <div className="day-amt">{day === 7 ? '1.5M' : '500K'}</div>
                <div className="day-check">{done ? '✅' : today ? '🎁' : '🔒'}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <div className="section-title">🎟️ Invitation code</div>
        <p className="muted" style={{ marginTop: -6 }}>Share your code — your friend gets +50,000 coins on signup, you get +100,000 coins.</p>
        <div className="invite-code" style={{ marginTop: 12 }}>{invite.code || '—'}</div>
        <div className="row" style={{ gap: 10, marginTop: 12, justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={copyCode}>{copied ? 'Copied ✓' : 'Copy code'}</button>
          <span className="muted">Invited: {invite.invitedCount} · Earned: 🪙 {invite.totalEarned.toLocaleString()}</span>
        </div>
        {invite.invited.length > 0 && (
          <>
            <div className="divider" />
            <div className="stack" style={{ gap: 2 }}>
              {invite.invited.map((u) => (
                <div key={u.id} className="member-row">
                  <span className="name">@{u.username}</span>
                  <span className="muted">{new Date(u.createdAt + 'Z').toLocaleDateString()}</span>
                  <span className="coin-plus">+{u.reward.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
