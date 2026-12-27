import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type CallLog } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Avatar } from '../components/Avatar';

const COLORS = ['#7c5cff', '#ff5c8a', '#22c55e', '#f59e0b', '#06b6d4', '#ec4899', '#8b5cf6', '#14b8a6'];

export function Profile() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || COLORS[0]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [calls, setCalls] = useState<CallLog[]>([]);

  useEffect(() => {
    api<{ calls: CallLog[] }>('/calls/history')
      .then((res) => setCalls(res.calls))
      .catch(() => {});
  }, []);

  if (!user) return null;

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const res = await api<{ user: NonNullable<typeof user> }>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ displayName, bio, avatarColor }),
      });
      updateUser(res.user);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page page-narrow">
      <div className="eyebrow">Me</div>
      <h1 className="page-title">@{user.username}</h1>
      <p className="page-sub">This profile is saved on the server and follows you to every device.</p>

      <div className="card card-gold" style={{ marginTop: 20 }}>
        <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
          <Avatar name={displayName || user.displayName} color={avatarColor} size="xl" />
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{displayName || user.displayName}</div>
            <div className="muted">@{user.username}</div>
            <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              {user.vipLevel > 0 && <span className="badge badge-vip">{user.vipBadge} {user.vipName}</span>}
              {user.role === 'owner' && <span className="badge badge-owner">👑 Owner</span>}
              {user.role === 'admin' && <span className="badge badge-accent">Admin</span>}
              <span className="badge">🪙 {user.coins.toLocaleString()}</span>
            </div>
            <div className="muted" style={{ marginTop: 6 }}>Joined {new Date(user.createdAt).toLocaleDateString()}</div>
          </div>
        </div>
        <div className="divider" />
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => navigate('/wallet')}>🪙 Wallet &amp; VIP</button>
          <button className="btn" onClick={() => navigate('/events')}>🎁 Daily task &amp; invite</button>
          <button
            className="btn btn-danger"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            Log out
          </button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <h3 className="section-title">Edit profile</h3>
        {error && <div className="form-error">{error}</div>}
        {saved && <div className="form-success">Profile updated.</div>}
        <form onSubmit={onSave}>
          <div className="field">
            <label className="label" htmlFor="displayName">Display name</label>
            <input id="displayName" className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={40} />
          </div>
          <div className="field">
            <label className="label" htmlFor="bio">Bio</label>
            <textarea id="bio" className="textarea" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={160} placeholder="A line about you" />
          </div>
          <div className="field">
            <span className="label">Avatar colour</span>
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAvatarColor(c)}
                  aria-label={`Choose ${c}`}
                  style={{
                    width: 34, height: 34, borderRadius: '50%', background: c,
                    border: avatarColor === c ? '3px solid #fff' : '2px solid transparent', cursor: 'pointer',
                  }}
                />
              ))}
            </div>
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? <span className="spinner" /> : 'Save changes'}
          </button>
        </form>
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <h3 className="section-title">Recent calls</h3>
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
    </div>
  );
}
