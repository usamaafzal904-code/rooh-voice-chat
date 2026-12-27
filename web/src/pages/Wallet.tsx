import { useCallback, useEffect, useState } from 'react';
import { api, type AdminLog, type EconomyOverview, type User, type VipLevel } from '../lib/api';
import { useAuth } from '../lib/auth';

export function Wallet() {
  const { user, updateUser } = useAuth();
  const [data, setData] = useState<EconomyOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState('');
  const [tab, setTab] = useState<'vip' | 'recharge' | 'history' | 'admin'>('vip');
  const [confirmLevel, setConfirmLevel] = useState<VipLevel | null>(null);

  // Owner/admin panel state
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [grantAmount, setGrantAmount] = useState('100000');
  const [grantNote, setGrantNote] = useState('Owner coin distribution');
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [merchantName, setMerchantName] = useState('');
  const [merchantContact, setMerchantContact] = useState('');
  const [merchantRegion, setMerchantRegion] = useState('');

  const isAdmin = user?.role === 'owner' || user?.role === 'admin';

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

  const loadAdmin = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [u, l] = await Promise.all([
        api<{ users: User[] }>(`/economy/admin/users?q=${encodeURIComponent(search)}`),
        api<{ logs: AdminLog[] }>('/economy/admin/logs'),
      ]);
      setUsers(u.users);
      setLogs(l.logs);
    } catch (err) {
      showToast((err as Error).message);
    }
  }, [isAdmin, search, showToast]);

  useEffect(() => {
    if (tab === 'admin') loadAdmin();
  }, [tab, loadAdmin]);

  async function claimDaily() {
    setBusy('daily');
    try {
      const res = await api<{ amount: number; cycleDay: number }>('/economy/daily-task', { method: 'POST' });
      showToast(`+${res.amount.toLocaleString()} coins — day ${res.cycleDay}/7`);
      await load();
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setBusy('');
    }
  }

  async function upgrade(level: VipLevel) {
    setConfirmLevel(null);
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

  async function recharge(packageId: string) {
    setBusy(`pkg-${packageId}`);
    try {
      const res = await api<{ credited: number }>('/economy/recharge', { method: 'POST', body: JSON.stringify({ packageId }) });
      showToast(`+${res.credited.toLocaleString()} coins added (demo top-up — no real payment)`);
      await load();
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setBusy('');
    }
  }

  async function grant(target: User) {
    const amount = Math.trunc(Number(grantAmount));
    if (!amount) return showToast('Enter an amount');
    setBusy(`grant-${target.id}`);
    try {
      await api('/economy/admin/grant', { method: 'POST', body: JSON.stringify({ userId: target.id, amount, note: grantNote }) });
      showToast(`${amount > 0 ? '+' : ''}${amount.toLocaleString()} coins → @${target.username}`);
      await loadAdmin();
      await load();
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setBusy('');
    }
  }

  async function addMerchant() {
    if (!merchantName.trim()) return showToast('Merchant name required');
    setBusy('merchant');
    try {
      await api('/economy/admin/merchants', {
        method: 'POST',
        body: JSON.stringify({ name: merchantName, contact: merchantContact, region: merchantRegion }),
      });
      setMerchantName('');
      setMerchantContact('');
      setMerchantRegion('');
      showToast('Offline merchant added');
      await load();
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setBusy('');
    }
  }

  if (loading) {
    return <div className="loading-page"><span className="spinner" /><span>Loading wallet…</span></div>;
  }
  if (!data) {
    return <div className="page page-narrow"><div className="form-error">{error || 'Could not load wallet'}</div></div>;
  }

  const { user: me, vip, packages, transactions, daily, merchants } = data;

  return (
    <div className="page">
      <div className="eyebrow">Wallet</div>
      <h1 className="page-title">Coins &amp; VIP</h1>
      <p className="page-sub">Your balance is saved on the server and follows you to every device.</p>

      {error && <div className="form-error" style={{ marginTop: 18 }}>{error}</div>}

      <div className="wallet-top">
        <div className="card card-gold">
          <div className="muted">Coin balance</div>
          <div className="coin-big">🪙 {me.coins.toLocaleString()}</div>
          <div className="row" style={{ gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={claimDaily} disabled={!daily.available || busy === 'daily'}>
              {daily.available ? `Daily task +${daily.amount.toLocaleString()}` : 'Daily task claimed ✓'}
            </button>
            <span className="muted">Day {daily.cycleDay}/7</span>
          </div>
          <p className="muted" style={{ marginTop: 12, lineHeight: 1.6 }}>
            Earn: daily task (500,000/day), gifts received, invitations. Spend: gifts, lucky gifts, VIP 1–8.
          </p>
        </div>

        <div className="card" style={{ borderColor: `${vip.info.color}55` }}>
          <div className="muted">Your VIP status</div>
          <div className="vip-big" style={{ color: vip.info.color }}>{vip.info.badge} {vip.info.name}</div>
          {vip.expiresAt && <div className="muted" style={{ marginTop: 6 }}>Active until {new Date(vip.expiresAt).toLocaleDateString()}</div>}
          <div className="muted" style={{ marginTop: 10 }}>VIP points: {vip.points.toLocaleString()}</div>
          <ul className="perk-list">
            {vip.info.perks.map((p) => <li key={p}>✓ {p}</li>)}
          </ul>
        </div>
      </div>

      <div className="tabs" style={{ marginTop: 24 }}>
        <button className={`tab ${tab === 'vip' ? 'active' : ''}`} onClick={() => setTab('vip')}>👑 VIP 1–8</button>
        <button className={`tab ${tab === 'recharge' ? 'active' : ''}`} onClick={() => setTab('recharge')}>💳 Recharge</button>
        <button className={`tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>🧾 History</button>
        {isAdmin && <button className={`tab ${tab === 'admin' ? 'active' : ''}`} onClick={() => setTab('admin')}>🛠️ Owner panel</button>}
      </div>

      {tab === 'vip' && (
        <>
          <p className="muted" style={{ marginTop: -6, marginBottom: 12 }}>VIP is bought with coins only — no free VIP. Each level lasts 30 days.</p>
          <div className="grid grid-3">
            {vip.levels.filter((l) => l.level > 0).map((l) => {
              const owned = vip.level >= l.level;
              const next = l.level > vip.level;
              return (
                <div key={l.level} className={`card vip-card ${owned ? 'owned' : ''}`} style={{ borderColor: `${l.color}44` }}>
                  <div className="row-between">
                    <div className="vip-card-name" style={{ color: l.color }}>{l.badge} {l.name}</div>
                    {owned && <span className="badge badge-live">Active</span>}
                  </div>
                  <div className="vip-price">🪙 {l.priceCoins.toLocaleString()} <span className="muted">/ 30 days</span></div>
                  <ul className="perk-list">
                    {l.perks.map((p) => <li key={p}>✓ {p}</li>)}
                  </ul>
                  <button
                    className={`btn ${next ? 'btn-primary' : ''} btn-block`}
                    disabled={owned || !next || busy === `vip-${l.level}`}
                    onClick={() => setConfirmLevel(l)}
                  >
                    {owned ? 'Unlocked' : busy === `vip-${l.level}` ? 'Buying…' : `Buy ${l.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {tab === 'recharge' && (
        <>
          <p className="muted" style={{ marginTop: -6, marginBottom: 12 }}>
            Demo top-up: coins are credited instantly and no real payment is taken. For real coins, contact an official offline merchant below.
          </p>
          <div className="grid grid-3">
            {packages.map((p) => (
              <div key={p.id} className="card pkg-card">
                <div className="pkg-coins">🪙 {(p.coins + p.bonus).toLocaleString()}</div>
                <div className="muted">{p.coins.toLocaleString()} coins{p.bonus > 0 ? ` + ${p.bonus} bonus` : ''}</div>
                <div className="pkg-price">{p.priceLabel}</div>
                <button className="btn btn-primary btn-block" onClick={() => recharge(p.id)} disabled={busy === `pkg-${p.id}`}>
                  {busy === `pkg-${p.id}` ? 'Adding…' : 'Top up (demo)'}
                </button>
              </div>
            ))}
          </div>

          <h2 className="section-title" style={{ marginTop: 28 }}>🏪 Official offline coin merchants</h2>
          <p className="muted" style={{ marginTop: -6, marginBottom: 12 }}>Coins are sold only by these offline merchants — there is no online merchant.</p>
          {merchants.length === 0 ? (
            <div className="card"><p className="muted" style={{ margin: 0 }}>No offline merchants listed yet.</p></div>
          ) : (
            <div className="grid grid-2">
              {merchants.map((m) => (
                <div key={m.id} className="card">
                  <div className="row-between">
                    <div style={{ fontWeight: 800 }}>🏪 {m.name}</div>
                    {m.region && <span className="badge">{m.region}</span>}
                  </div>
                  <div className="muted" style={{ marginTop: 6 }}>📞 {m.contact || 'Contact in person'}</div>
                  {m.note && <div className="muted" style={{ marginTop: 4 }}>{m.note}</div>}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'history' && (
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
                    {t.amount >= 0 ? '+' : ''}{t.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'admin' && isAdmin && (
        <>
          <div className="card card-gold">
            <div className="section-title">👑 Owner coin distribution</div>
            <p className="muted" style={{ marginTop: -6 }}>Search a user and grant (or deduct) coins. Only the owner can deduct.</p>
            <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
              <input className="input" style={{ maxWidth: 240 }} placeholder="Search username…" value={search} onChange={(e) => setSearch(e.target.value)} />
              <button className="btn" onClick={loadAdmin}>Search</button>
            </div>
            <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
              <input className="input" style={{ maxWidth: 180 }} type="number" value={grantAmount} onChange={(e) => setGrantAmount(e.target.value)} placeholder="Amount" />
              <input className="input" style={{ maxWidth: 260 }} value={grantNote} onChange={(e) => setGrantNote(e.target.value)} placeholder="Note" />
            </div>
            <div className="stack" style={{ gap: 2, marginTop: 12 }}>
              {users.map((u) => (
                <div key={u.id} className="member-row">
                  <span className="name">@{u.username} <span className="muted">({u.role})</span></span>
                  <span className="muted">🪙 {u.coins.toLocaleString()}</span>
                  <button className="btn btn-sm btn-primary" disabled={busy === `grant-${u.id}`} onClick={() => grant(u)}>Grant</button>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <div className="section-title">🏪 Add offline merchant</div>
            <div className="grid grid-3">
              <input className="input" placeholder="Name" value={merchantName} onChange={(e) => setMerchantName(e.target.value)} />
              <input className="input" placeholder="Contact (phone/WhatsApp)" value={merchantContact} onChange={(e) => setMerchantContact(e.target.value)} />
              <input className="input" placeholder="Region / city" value={merchantRegion} onChange={(e) => setMerchantRegion(e.target.value)} />
            </div>
            <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={addMerchant} disabled={busy === 'merchant'}>Add merchant</button>
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <div className="section-title">📜 Admin log</div>
            {logs.length === 0 ? <p className="muted">No actions yet.</p> : (
              <div className="stack" style={{ gap: 2 }}>
                {logs.map((l) => (
                  <div key={l.id} className="member-row">
                    <span className="name">@{l.admin} → @{l.target || '—'}</span>
                    <span className="muted">{l.note}</span>
                    <span className={l.amount >= 0 ? 'coin-plus' : 'coin-minus'}>{l.amount >= 0 ? '+' : ''}{l.amount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {confirmLevel && (
        <div className="call-overlay" onClick={() => setConfirmLevel(null)}>
          <div className="call-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 40 }}>{confirmLevel.badge}</div>
            <div className="call-name">{confirmLevel.name}</div>
            <div className="call-status">30 days · {confirmLevel.priceCoins.toLocaleString()} coins</div>
            <div className="muted" style={{ marginTop: 10 }}>Your balance: 🪙 {me.coins.toLocaleString()}</div>
            {me.coins < confirmLevel.priceCoins && (
              <div className="form-error" style={{ marginTop: 12 }}>Not enough coins — top up or ask an offline merchant.</div>
            )}
            <div className="call-actions">
              <button className="btn" onClick={() => setConfirmLevel(null)}>Cancel</button>
              <button
                className="btn btn-primary"
                disabled={me.coins < confirmLevel.priceCoins || busy === `vip-${confirmLevel.level}`}
                onClick={() => upgrade(confirmLevel)}
              >
                {busy === `vip-${confirmLevel.level}` ? 'Buying…' : 'Buy with coins'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
