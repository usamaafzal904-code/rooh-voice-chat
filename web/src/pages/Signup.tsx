import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';

export function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signup({ username: username.trim(), email: email.trim(), password, displayName: displayName.trim(), inviteCode: inviteCode.trim() });
      navigate('/rooms');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-hero">
        <div className="eyebrow">Rooh Voice Chat</div>
        <h1>Awaz se judo, <span className="hero-gradient">dil se baat karo.</span></h1>
        <p>Live voice rooms, 1-on-1 calls, gifts, lucky gifts, VIP 1–8 aur coins — sab ek jagah. Web par ya mobile par, same account.</p>
        <div className="hero-features">
          <div className="hero-feature"><div className="hero-feature-icon">🎙️</div><span>Multi-user voice rooms with speaking indicators</span></div>
          <div className="hero-feature"><div className="hero-feature-icon">🎁</div><span>Gifts, lucky gifts and emoji reactions</span></div>
          <div className="hero-feature"><div className="hero-feature-icon">👑</div><span>VIP 1–8 with coins, daily 500,000 coin task</span></div>
        </div>
      </div>

      <form className="auth-card" onSubmit={onSubmit}>
        <h2>Create account</h2>
        <p className="page-sub">Join Rooh and get 100 coins welcome bonus.</p>

        {error && <div className="form-error" style={{ marginTop: 14 }}>{error}</div>}

        <div className="field" style={{ marginTop: 14 }}>
          <label className="label" htmlFor="username">Username</label>
          <input id="username" className="input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="ali_92" autoComplete="username" required />
        </div>
        <div className="field">
          <label className="label" htmlFor="email">Email</label>
          <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ali@example.com" autoComplete="email" required />
        </div>
        <div className="field">
          <label className="label" htmlFor="displayName">Display name (optional)</label>
          <input id="displayName" className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Ali" />
        </div>
        <div className="field">
          <label className="label" htmlFor="password">Password</label>
          <input id="password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" autoComplete="new-password" required />
        </div>
        <div className="field">
          <label className="label" htmlFor="inviteCode">Invitation code (optional)</label>
          <input id="inviteCode" className="input" value={inviteCode} onChange={(e) => setInviteCode(e.target.value.toUpperCase())} placeholder="e.g. Q3A5ZM" maxLength={8} />
          <div className="muted" style={{ marginTop: 5 }}>Use a friend's code and get +50,000 coins.</div>
        </div>

        <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy}>
          {busy ? <span className="spinner" /> : 'Create account'}
        </button>

        <div className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </form>
    </div>
  );
}
