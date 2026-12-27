import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, type Room } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Avatar } from '../components/Avatar';

export function Rooms() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [topic, setTopic] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [vipOnly, setVipOnly] = useState(false);
  const [minVipLevel, setMinVipLevel] = useState(1);
  const [maxParticipants, setMaxParticipants] = useState(12);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [filter, setFilter] = useState<'all' | 'vip' | 'mine'>('all');

  async function load() {
    try {
      const res = await api<{ rooms: Room[] }>('/rooms');
      setRooms(res.rooms);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setCreateError('');
    setCreating(true);
    try {
      const res = await api<{ room: Room }>('/rooms', {
        method: 'POST',
        body: JSON.stringify({ name, description, topic, isPrivate, maxParticipants, vipOnly, minVipLevel }),
      });
      setShowCreate(false);
      setName('');
      setDescription('');
      setTopic('');
      setIsPrivate(false);
      setVipOnly(false);
      setMinVipLevel(1);
      navigate(`/rooms/${res.room.id}`);
    } catch (err) {
      setCreateError((err as Error).message);
    } finally {
      setCreating(false);
    }
  }

  const shown = rooms.filter((r) => (filter === 'vip' ? r.vipOnly : filter === 'mine' ? r.isMember : true));

  return (
    <div className="page">
      <div className="row-between" style={{ marginBottom: 18 }}>
        <div>
          <div className="eyebrow">Party</div>
          <h1 className="page-title">Live voice rooms</h1>
          <p className="page-sub">Join a room, talk with friends, send gifts.</p>
        </div>
        <button className="btn btn-primary btn-lg" onClick={() => setShowCreate((v) => !v)}>
          {showCreate ? 'Close' : '+ New room'}
        </button>
      </div>

      <div className="tabs">
        <button className={`tab ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>All rooms</button>
        <button className={`tab ${filter === 'vip' ? 'active' : ''}`} onClick={() => setFilter('vip')}>👑 VIP rooms</button>
        <button className={`tab ${filter === 'mine' ? 'active' : ''}`} onClick={() => setFilter('mine')}>My rooms</button>
      </div>

      {showCreate && (
        <form className="card" style={{ marginBottom: 20 }} onSubmit={onCreate}>
          <h3 className="section-title">Create a room</h3>
          {createError && <div className="form-error">{createError}</div>}
          <div className="grid grid-2">
            <div className="field">
              <label className="label" htmlFor="room-name">Room name</label>
              <input id="room-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Late night chai" required />
            </div>
            <div className="field">
              <label className="label" htmlFor="room-topic">Topic</label>
              <input id="room-topic" className="input" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Music, tech, life…" />
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor="room-desc">Description</label>
            <textarea id="room-desc" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this room about?" />
          </div>
          <div className="row" style={{ gap: 18, flexWrap: 'wrap' }}>
            <div className="field" style={{ marginBottom: 0, minWidth: 150 }}>
              <label className="label" htmlFor="room-max">Max participants</label>
              <input id="room-max" className="input" type="number" min={2} max={100} value={maxParticipants} onChange={(e) => setMaxParticipants(Number(e.target.value))} />
            </div>
            <label className="row" style={{ gap: 8, cursor: 'pointer', marginTop: 22 }}>
              <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
              <span style={{ fontSize: 14 }}>Private room</span>
            </label>
            <label className="row" style={{ gap: 8, cursor: 'pointer', marginTop: 22 }}>
              <input type="checkbox" checked={vipOnly} onChange={(e) => setVipOnly(e.target.checked)} />
              <span style={{ fontSize: 14 }}>VIP-only room</span>
            </label>
            {vipOnly && (
              <div className="field" style={{ marginBottom: 0, minWidth: 150 }}>
                <label className="label" htmlFor="room-vip">Minimum VIP level</label>
                <select id="room-vip" className="select" value={minVipLevel} onChange={(e) => setMinVipLevel(Number(e.target.value))}>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((l) => (
                    <option key={l} value={l}>VIP {l}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          {user && user.vipLevel === 0 && vipOnly && (
            <p className="muted" style={{ marginTop: 10 }}>VIP-only rooms need VIP 1 or higher — buy VIP with coins in Wallet.</p>
          )}
          <div style={{ marginTop: 16 }}>
            <button className="btn btn-primary" type="submit" disabled={creating}>
              {creating ? <span className="spinner" /> : 'Create room'}
            </button>
          </div>
        </form>
      )}

      {error && <div className="form-error">{error}</div>}

      {loading ? (
        <div className="loading-page"><span className="spinner" /><span>Loading rooms…</span></div>
      ) : shown.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🎙️</div>
          <h3>No rooms yet</h3>
          <p>Be the first to open a voice room.</p>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>Create the first room</button>
        </div>
      ) : (
        <div className="grid grid-2">
          {shown.map((room) => (
            <Link key={room.id} to={`/rooms/${room.id}`} className="room-card">
              <div className="room-card-top">
                <div className="room-icon">{room.isPrivate ? '🔒' : room.vipOnly ? '👑' : '🎙️'}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <div className="room-name">{room.name}</div>
                    {room.isOwner && <span className="badge badge-accent">Owner</span>}
                    {room.vipOnly && <span className="badge badge-vip">👑 VIP{room.minVipLevel}+</span>}
                  </div>
                  <div className="room-desc">{room.description || room.topic || 'A voice room on Rooh'}</div>
                </div>
              </div>
              <div className="room-meta">
                {room.liveCount > 0 ? <span className="live-dot">● {room.liveCount} live</span> : <span>Empty right now</span>}
                <span>·</span>
                <span>Up to {room.maxParticipants}</span>
                <span>·</span>
                <span className="row" style={{ gap: 6 }}>
                  <Avatar name={room.owner.displayName} color={room.owner.avatarColor} size="sm" />
                  {room.owner.displayName}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
