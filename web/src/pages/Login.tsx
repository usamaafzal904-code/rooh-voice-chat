import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(identifier.trim(), password);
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
          Awaz se judo, <span className="hero-gradient">dil se baat karo.</span>
        </h1>
        <p>
          Live voice rooms, private 1-on-1 calls aur apni community — sab ek jagah. Web par ya mobile par,
          same account, same rooms.
        </p>
        <div className="hero-features">
          <div className="hero-feature">
            <div className="hero-feature-icon">🎙️</div>
            <span>Multi-user voice rooms with live speaking indicators</span>
          </div>
          <div className="hero-feature">
            <div className="hero-feature-icon">📞</div>
            <span>Private 1-on-1 voice calls with call history</span>
          </div>
          <div className="hero-feature">
            <div className="hero-feature-icon">☁️</div>
            <span>Your account and rooms sync across every device</span>
          </div>
        </div>
      </div>

      <form className="auth-card" onSubmit={onSubmit}>
        <h2>Welcome back</h2>
        <p className="page-sub">Sign in to join your rooms and calls.</p>

        {error && <div className="form-error">{error}</div>}

        <div className="field">
          <label className="label" htmlFor="identifier">
            Username or email
          </label>
          <input
            id="identifier"
            className="input"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="ali or ali@example.com"
            autoComplete="username"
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
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
        </div>

        <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy}>
          {busy ? <span className="spinner" /> : 'Sign in'}
        </button>

        <div className="auth-switch">
          New to Rooh? <Link to="/signup">Create an account</Link>
        </div>
      </form>
    </div>
  );
}
