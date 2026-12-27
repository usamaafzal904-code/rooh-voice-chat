import { BrowserRouter, Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { Rooms } from './pages/Rooms';
import { VoiceRoom } from './pages/VoiceRoom';
import { Profile } from './pages/Profile';
import { Wallet } from './pages/Wallet';
import { Events } from './pages/Events';
import { Messages } from './pages/Messages';
import { Avatar } from './components/Avatar';

function TopBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;

  return (
    <header className="topbar">
      <NavLink to="/rooms" className="brand">
        <span className="brand-mark">🎙</span>
        <span className="brand-text">Rooh</span>
      </NavLink>
      <div className="topbar-spacer" />
      <NavLink to="/wallet" className="coin-chip" title="Your coin balance">
        🪙 {user.coins.toLocaleString()}
      </NavLink>
      {user.vipLevel > 0 && (
        <span className="vip-chip" style={{ color: user.vipColor, borderColor: `${user.vipColor}55` }} title={user.vipName}>
          {user.vipBadge} VIP{user.vipLevel}
        </span>
      )}
      {user.role === 'owner' && <span className="badge badge-owner">👑 Owner</span>}
      <NavLink to="/profile" className="user-chip">
        <Avatar name={user.displayName} color={user.avatarColor} size="sm" />
        <span className="chip-name">{user.displayName}</span>
      </NavLink>
      <button
        className="btn btn-ghost btn-sm"
        onClick={() => {
          logout();
          navigate('/login');
        }}
      >
        Log out
      </button>
    </header>
  );
}

function BottomNav() {
  const { user } = useAuth();
  if (!user) return null;
  const items = [
    { to: '/rooms', icon: '🎉', label: 'Party' },
    { to: '/events', icon: '🎁', label: 'Events' },
    { to: '/messages', icon: '💬', label: 'Messages' },
    { to: '/wallet', icon: '🪙', label: 'Wallet' },
    { to: '/profile', icon: '👤', label: 'Me' },
  ];
  return (
    <nav className="bottom-nav">
      {items.map((it) => (
        <NavLink key={it.to} to={it.to} className={({ isActive }) => `bnav-item ${isActive ? 'active' : ''}`}>
          <span className="bnav-icon">{it.icon}</span>
          <span>{it.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="loading-page">
        <span className="spinner" />
        <span>Loading…</span>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PublicOnly({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/rooms" replace />;
  return <>{children}</>;
}

function Shell() {
  return (
    <div className="app-shell">
      <TopBar />
      <Routes>
        <Route path="/" element={<Navigate to="/rooms" replace />} />
        <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
        <Route path="/signup" element={<PublicOnly><Signup /></PublicOnly>} />
        <Route path="/rooms" element={<RequireAuth><Rooms /></RequireAuth>} />
        <Route path="/rooms/:id" element={<RequireAuth><VoiceRoom /></RequireAuth>} />
        <Route path="/events" element={<RequireAuth><Events /></RequireAuth>} />
        <Route path="/messages" element={<RequireAuth><Messages /></RequireAuth>} />
        <Route path="/wallet" element={<RequireAuth><Wallet /></RequireAuth>} />
        <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
        <Route path="*" element={<Navigate to="/rooms" replace />} />
      </Routes>
      <BottomNav />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </BrowserRouter>
  );
}
