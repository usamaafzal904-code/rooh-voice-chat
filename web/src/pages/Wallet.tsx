import { useCallback, useEffect, useState } from 'react';
import { api, type EconomyOverview, type VipLevel } from '../lib/api';
import { useAuth } from '../lib/auth';

export function Wallet() {
  const { updateUser } = useAuth();
  const [data, setData] = useState<EconomyOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await api<EconomyOverview>('/economy/overview');
      setData(res);
      updateUser(res.user);
      setError('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [updateUser]);

  useEffect(() => {
    load();
  }, [load]);

  async function claimDaily() {
    setBusy('daily');
    try {
      const res = await api<{ amount: number; user: EconomyOverview['user'] }>('/economy/daily-bonus', { method: 'POST' });
      showToast(`+${res.amount} coins daily bonus claimed`);
      await load();
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setBusy('');
    }
  }

  async function upgrade(level: VipLevel) {
    if (!window.confirm(`Upgrade to ${level.name} for ${level.priceCoins} coins (30 days)?`)) return;
    setBusy(`vip-${level.level}`);
    try {
      await api('/economy/vip/upgrade', { method: 'POST', body: JSON.stringify({ level: level.level }) });
      showToast(`You are now ${level.name} ${level.badge}`);
      await load();
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setBusy('');
    }
  }

  async function recharge(packageId: string, coins: number) {
    setBusy(`pkg-${packageId}`);
    try {
      const res = await api<{ credited: number }>('/economy/recharge', {
        method: 'POST',
        body: JSON.stringify({ packageId }),
      });
      showToast(`+${res.credited} coins added (demo top-up — no real payment)`);
      await load();
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setBusy('');
    }
  }

  if (loading) {
    return (
      <div className="loading-page">
        <span className="spinner" />
        <span>Loading wallet…</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="page page-narrow">
        <div className="form-error">{error || 'Could not load wallet'}</div>
      </div>
    );
  }

  const { user, vip, packages, transactions, dailyBonusAvailable, dailyBonusAmount } = data;

  return (
    <div className="page">
      <div className="eyebrow">Wallet</div>
      <h1 className="page-title">Coins &amp; VIP</h1>
      <p className="page-sub">Your balance is saved on the server and follows you to every device.</p>

      {error && <div className="form-error" style={{ marginTop: 18 }}>{error}</div>}

      <div className="wallet-top">
        <div className="card wallet-balance">
          <div className="muted">Coin balance</div>
          <div className="coin-big">🪙 {user.coins.toLocaleString()}</div>
          <div className="row" style={{ gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={claimDaily} disabled={!dailyBonusAvailable || busy === 'daily'}>
              {dailyBonusAvailable ? `Claim daily bonus (+${dailyBonusAmount})` : 'Daily bonus claimed ✓'}
            </button>
          </div>
          <p className="muted" style={{ marginTop: 12, lineHeight: 1.6 }}>
            Earn coins from the daily bonus, gifts you receive, and top-ups. Spend them on gifts and VIP.
          </p>
        </div>

        <div className="card wallet-vip" style={{ borderColor: `${vip.info.color}55` }}>
          <div className="muted">Your VIP status</div>
          <div className="vip-big" style={{ color: vip.info.color }}>
            {vip.info.badge} {vip.info.name}
          </div>
          {vip.expiresAt && (
            <div className="muted" style={{ marginTop: 6 }}>
              Active until {new Date(vip.expiresAt).toLocaleDateString()}
            </div>
          )}
          <div className="muted" style={{ marginTop: 10 }}>
            VIP points: {vip.points.toLocaleString()}
          </div>
          <ul className="perk-list">
            {vip.info.perks.map((p) => (
              <li key={p}>✓ {p}</li>
            ))}
          </ul>
        </div>
      </div>

      <h2 className="section-title" style={{ marginTop: 34 }}>VIP levels</h2>
      <div className="grid grid-3">
        {vip.levels
          .filter((l) => l.level > 0)
          .map((l) => {
            const owned = vip.level >= l.level;
            const next = l.level === vip.level + 1;
            return (
              <div key={l.level} className={`card vip-card ${owned ? 'owned' : ''}`} style={{ borderColor: `${l.color}44` }}>
                <div className="row-between">
                  <div className="vip-card-name" style={{ color: l.color }}>
                    {l.badge} {l.name}
                  </div>
                  {owned && <span className="badge badge-live">Active</span>}
                </div>
                <div className="vip-price">🪙 {l.priceCoins.toLocaleString()} <span className="muted">/ 30 days</span></div>
                <ul className="perk-list">
                  {l.perks.map((p) => (
                    <li key={p}>✓ {p}</li>
                  ))}
                </ul>
                <button
                  className={`btn ${next ? 'btn-primary' : ''} btn-block`}
                  disabled={owned || !next || busy === `vip-${l.level}`}
                  onClick={() => upgrade(l)}
                >
                  {owned ? 'Unlocked' : next ? (busy === `vip-${l.level}` ? 'Upgrading…' : `Upgrade to ${l.name}`) : 'Upgrade previous level first'}
                </button>
              </div>
            );
          })}
      </div>

      <h2 className="section-title" style={{ marginTop: 34 }}>Recharge coins</h2>
      <p className="muted" style={{ marginTop: -8, marginBottom: 14 }}>
        Demo top-up: coins are credited instantly and no real payment is taken. Connect a payment provider before charging money.
      </p>
      <div className="grid grid-3">
        {packages.map((p) => (
          <div key={p.id} className="card pkg-card">
            <div className="pkg-coins">🪙 {(p.coins + p.bonus).toLocaleString()}</div>
            <div className="muted">
              {p.coins.toLocaleString()} coins{p.bonus > 0 ? ` + ${p.bonus} bonus` : ''}
            </div>
            <div className="pkg-price">{p.priceLabel}</div>
            <button
              className="btn btn-primary btn-block"
              onClick={() => recharge(p.id, p.coins + p.bonus)}
              disabled={busy === `pkg-${p.id}`}
            >
              {busy === `pkg-${p.id}` ? 'Adding…' : 'Top up (demo)'}
            </button>
          </div>
        ))}
      </div>

      <h2 className="section-title" style={{ marginTop: 34 }}>Coin history</h2>
      <div className="card">
        {transactions.length === 0 ? (
          <p className="muted">No transactions yet.</p>
        ) : (
          <div className="stack" style={{ gap: 2 }}>
            {transactions.map((t) => (
              <div key={t.id} className="member-row">
                <span className="name">{t.note || t.type}</span>
                <span className="muted">{new Date(t.createdAt + 'Z').toLocaleString()}</span>
                <span className={t.amount >= 0 ? 'coin-plus' : 'coin-minus'}>
                  {t.amount >= 0 ? '+' : ''}
                  {t.amount}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
