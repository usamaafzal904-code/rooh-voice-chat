import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';

export function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signup({ username: username.trim(), email: email.trim(), password, displayName: displayName.trim() });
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
        <h1>
          Apni <span className="hero-gradient">awaz</span> ko ek ghar do.
        </h1>
        <p>
          Ek account banao aur apne dostoon ke saath voice rooms mein baat karo. Har device par wahi account,
          wahi rooms, wahi log.
        </p>
        <div className="hero-features">
          <div className="hero-feature">
            <div className="hero-feature-icon">✨</div>
            <span>Create rooms and invite your people</span>
          </div>
          <div className="hero-feature">
            <div className="hero-feature-icon">🔒</div>
            <span>Private rooms for your inner circle</span>
          </div>
          <div className="hero-feature">
            <div className="hero-feature-icon">📱</div>
            <span>Works in Chrome and on Android / iOS</span>
          </div>
        </div>
      </div>

      <form className="auth-card" onSubmit={onSubmit}>
        <h2>Create your account</h2>
        <p className="page-sub">It takes less than a minute.</p>

        {error && <div className="form-error">{error}</div>}

        <div className="field">
          <label className="label" htmlFor="username">
            Username
          </label>
          <input
            id="username"
            className="input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="ali_raza"
            autoComplete="username"
            required
          />
          <span className="muted">3–20 characters: letters, numbers, underscore</span>
        </div>

        <div className="field">
          <label className="label" htmlFor="displayName">
            Display name
          </label>
          <input
            id="displayName"
            className="input"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Ali Raza"
            autoComplete="name"
          />
        </div>

        <div className="field">
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ali@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="field">
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            autoComplete="new-password"
            required
          />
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
