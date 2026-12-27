import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, type Gift, type LuckyGift, type Room, type RoomMember } from '../lib/api';
import { useAuth } from '../lib/auth';
import { getSocket } from '../lib/socket';
import { VoiceEngine } from '../lib/voice';
import { Avatar } from '../components/Avatar';
import { CallOverlay, type CallState } from '../components/CallOverlay';

interface LiveMember extends RoomMember {
  muted?: boolean;
  speaking?: boolean;
  socketId?: string;
}

export function VoiceRoom() {
  const { id } = useParams();
  const roomId = Number(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [room, setRoom] = useState<Room | null>(null);
  const [members, setMembers] = useState<LiveMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speakingIds, setSpeakingIds] = useState<Set<number>>(new Set());
  const [call, setCall] = useState<CallState | null>(null);
  const [toast, setToast] = useState('');
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [luckyGifts, setLuckyGifts] = useState<LuckyGift[]>([]);
  const [emojis, setEmojis] = useState<string[]>([]);
  const [giftTab, setGiftTab] = useState<'gifts' | 'lucky'>('gifts');
  const [giftTarget, setGiftTarget] = useState<LiveMember | null>(null);
  const [giftBusy, setGiftBusy] = useState('');
  const [giftBanner, setGiftBanner] = useState<{ emoji: string; text: string } | null>(null);
  const [emojiFloats, setEmojiFloats] = useState<{ id: number; emoji: string; left: number }[]>([]);
  const [coins, setCoins] = useState<number>(user?.coins ?? 0);

  const engineRef = useRef<VoiceEngine | null>(null);
  const callRef = useRef<CallState | null>(null);
  callRef.current = call;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  }, []);

  // Load gift catalogue + current coin balance
  useEffect(() => {
    api<{ gifts: Gift[]; luckyGifts: LuckyGift[]; emojis: string[]; user: { coins: number } }>('/economy/overview')
      .then((res) => {
        setGifts(res.gifts);
        setLuckyGifts(res.luckyGifts || []);
        setEmojis(res.emojis || []);
        setCoins(res.user.coins);
      })
      .catch(() => {});
  }, []);

  // Load room details
  useEffect(() => {
    let alive = true;
    setLoading(true);
    api<{ room: Room; members: RoomMember[] }>(`/rooms/${roomId}`)
      .then((res) => {
        if (!alive) return;
        setRoom(res.room);
        setMembers(res.members.map((m) => ({ ...m, muted: false, speaking: false })));
      })
      .catch((err) => alive && setError((err as Error).message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [roomId]);

  // Socket listeners for live presence
  useEffect(() => {
    if (!user) return;
    const socket = getSocket();

    const onMembers = (payload: { roomId: number; members: LiveMember[] }) => {
      if (payload.roomId !== roomId) return;
      setMembers((prev) => {
        const byId = new Map(prev.map((m) => [m.id, m]));
        return payload.members.map((m) => ({
          ...(byId.get(m.id) || ({} as LiveMember)),
          ...m,
          role: byId.get(m.id)?.role || 'member',
        }));
      });
    };

    const onSpeaking = (payload: { roomId: number; userId: number; speaking: boolean }) => {
      if (payload.roomId !== roomId) return;
      setSpeakingIds((prev) => {
        const next = new Set(prev);
        if (payload.speaking) next.add(payload.userId);
        else next.delete(payload.userId);
        return next;
      });
    };

    const onPeerJoined = (payload: { roomId: number; userId: number }) => {
      if (payload.roomId !== roomId) return;
      engineRef.current?.onPeerJoined(payload.userId);
    };

    const onIncoming = (payload: { callId: string; from: { id: number; displayName: string; avatarColor: string; username: string } }) => {
      if (callRef.current) return; // already in a call
      setCall({
        callId: payload.callId,
        peer: payload.from,
        direction: 'incoming',
        status: 'ringing',
      });
    };

    const onAccepted = (payload: { callId: string }) => {
      const c = callRef.current;
      if (!c || c.callId !== payload.callId) return;
      setCall({ ...c, status: 'connected' });
      engineRef.current?.beginCallMedia();
    };

    const onRejected = (payload: { callId: string; reason: string }) => {
      const c = callRef.current;
      if (!c || c.callId !== payload.callId) return;
      showToast(payload.reason === 'busy' ? 'User is busy' : 'Call declined');
      engineRef.current?.endCall();
      setCall(null);
    };

    const onEnded = (payload: { callId: string }) => {
      const c = callRef.current;
      if (!c || c.callId !== payload.callId) return;
      showToast('Call ended');
      engineRef.current?.endCall();
      setCall(null);
    };

    const onGift = (payload: { roomId: number; gift: { emoji: string; name: string; fromName: string; toName?: string } }) => {
      if (payload.roomId !== roomId) return;
      setGiftBanner({
        emoji: payload.gift.emoji,
        text: `${payload.gift.fromName} sent ${payload.gift.name}${payload.gift.toName ? ` to ${payload.gift.toName}` : ''}`,
      });
      window.setTimeout(() => setGiftBanner(null), 3500);
    };

    const onLucky = (payload: { roomId: number; lucky: { emoji: string; name: string; multiplier: number; payout: number; fromName: string; toName?: string } }) => {
      if (payload.roomId !== roomId) return;
      setGiftBanner({
        emoji: payload.lucky.emoji,
        text: `${payload.lucky.fromName} sent ${payload.lucky.name}${payload.lucky.toName ? ` to ${payload.lucky.toName}` : ''} — x${payload.lucky.multiplier} → ${payload.lucky.payout.toLocaleString()} coins!`,
      });
      window.setTimeout(() => setGiftBanner(null), 4000);
    };

    const onEmoji = (payload: { roomId: number; emoji: string; userName: string }) => {
      if (payload.roomId !== roomId) return;
      const id = Date.now() + Math.random();
      setEmojiFloats((prev) => [...prev, { id, emoji: payload.emoji, left: 20 + Math.random() * 60 }]);
      window.setTimeout(() => setEmojiFloats((prev) => prev.filter((e) => e.id !== id)), 1700);
    };

    socket.on('room:members', onMembers);
    socket.on('room:speaking', onSpeaking);
    socket.on('room:gift', onGift);
    socket.on('room:lucky', onLucky);
    socket.on('room:emoji', onEmoji);
    socket.on('room:peer-joined', onPeerJoined);
    socket.on('call:incoming', onIncoming);
    socket.on('call:accepted', onAccepted);
    socket.on('call:rejected', onRejected);
    socket.on('call:ended', onEnded);

    return () => {
      socket.off('room:members', onMembers);
      socket.off('room:speaking', onSpeaking);
      socket.off('room:gift', onGift);
      socket.off('room:lucky', onLucky);
      socket.off('room:emoji', onEmoji);
      socket.off('room:peer-joined', onPeerJoined);
      socket.off('call:incoming', onIncoming);
      socket.off('call:accepted', onAccepted);
      socket.off('call:rejected', onRejected);
      socket.off('call:ended', onEnded);
    };
  }, [roomId, user, showToast]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, []);

  async function joinRoom() {
    setJoining(true);
    setError('');
    try {
      const socket = getSocket();
      if (!engineRef.current) {
        engineRef.current = new VoiceEngine(socket, {
          onError: (m) => showToast(m),
          onCallEnded: (reason) => {
            if (reason === 'ended') showToast('Call ended');
            setCall(null);
          },
        });
      }
      await engineRef.current.joinRoom(roomId);
      setJoined(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setJoining(false);
    }
  }

  function leaveRoom() {
    engineRef.current?.leaveRoom();
    setJoined(false);
    setMuted(false);
    setSpeakingIds(new Set());
    navigate('/rooms');
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    engineRef.current?.setMuted(next);
  }

  async function startCall(peer: LiveMember) {
    if (!user || call) return;
    const socket = getSocket();
    const callId = `${user.id}-${peer.id}-${Date.now()}`;
    try {
      const res = await new Promise<{ ok?: boolean; error?: string }>((resolve) => {
        socket.emit('call:invite', { toUserId: peer.id, callId }, (r: any) => resolve(r || {}));
      });
      if (res.error) {
        showToast(res.error);
        return;
      }
      await engineRef.current?.startCall(peer.id, callId);
      setCall({ callId, peer, direction: 'outgoing', status: 'ringing' });
    } catch (err) {
      showToast((err as Error).message);
    }
  }

  async function acceptCall() {
    const c = callRef.current;
    if (!c) return;
    const socket = getSocket();
    await engineRef.current?.acceptCall(c.peer.id, c.callId);
    socket.emit('call:accept', { callId: c.callId, toUserId: c.peer.id });
    setCall({ ...c, status: 'connected' });
  }

  function rejectCall() {
    const c = callRef.current;
    if (!c) return;
    getSocket().emit('call:reject', { callId: c.callId, toUserId: c.peer.id, reason: 'declined' });
    setCall(null);
  }

  async function sendGift(gift: Gift) {
    const target = giftTarget;
    if (!target) return;
    setGiftBusy(gift.id);
    try {
      const res = await api<{ user: { coins: number } }>('/economy/gifts/send', {
        method: 'POST',
        body: JSON.stringify({ giftId: gift.id, toUserId: target.id, roomId }),
      });
      setCoins(res.user.coins);
      getSocket().emit('room:gift', {
        roomId,
        gift: { emoji: gift.emoji, name: gift.name, toName: target.displayName },
      });
      setGiftTarget(null);
      showToast(`${gift.emoji} ${gift.name} sent to ${target.displayName}`);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setGiftBusy('');
    }
  }

  async function sendLucky(gift: LuckyGift) {
    const target = giftTarget;
    if (!target) return;
    setGiftBusy(gift.id);
    try {
      const res = await api<{ lucky: { multiplier: number; payout: number }; user: { coins: number } }>('/economy/lucky/send', {
        method: 'POST',
        body: JSON.stringify({ giftId: gift.id, toUserId: target.id, roomId }),
      });
      setCoins(res.user.coins);
      getSocket().emit('room:lucky', {
        roomId,
        lucky: { emoji: gift.emoji, name: gift.name, multiplier: res.lucky.multiplier, payout: res.lucky.payout, toName: target.displayName },
      });
      setGiftTarget(null);
      showToast(`${gift.emoji} ${gift.name} → x${res.lucky.multiplier} = ${res.lucky.payout.toLocaleString()} coins`);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setGiftBusy('');
    }
  }

  function sendEmoji(emoji: string) {
    getSocket().emit('room:emoji', { roomId, emoji });
  }

  function hangUp() {
    const c = callRef.current;
    if (!c) return;
    if (c.status === 'ringing' && c.direction === 'outgoing') {
      getSocket().emit('call:reject', { callId: c.callId, toUserId: c.peer.id, reason: 'cancelled' });
    } else {
      getSocket().emit('call:end', { callId: c.callId, toUserId: c.peer.id, durationSeconds: 0 });
    }
    engineRef.current?.endCall();
    setCall(null);
  }

  if (loading) {
    return (
      <div className="loading-page">
        <span className="spinner" />
        <span>Loading room…</span>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="page page-narrow">
        <div className="empty">
          <div className="empty-icon">🚪</div>
          <h3>Room not found</h3>
          <p>{error || 'This room may have been deleted.'}</p>
          <button className="btn btn-primary" onClick={() => navigate('/rooms')}>
            Back to rooms
          </button>
        </div>
      </div>
    );
  }

  const liveMembers = members.filter((m) => m.socketId || m.id === user?.id);

  return (
    <div className="page">
      <div className="row-between" style={{ marginBottom: 22 }}>
        <div>
          <div className="eyebrow">{room.isPrivate ? 'Private room' : 'Voice room'}</div>
          <h1 className="page-title">{room.name}</h1>
          <p className="page-sub">{room.description || room.topic || 'A voice room on Rooh'}</p>
        </div>
        <button className="btn" onClick={() => navigate('/rooms')}>
          ← All rooms
        </button>
      </div>

      {error && <div className="form-error">{error}</div>}

      <div className="room-stage">
        <div className="stage-panel">
          <div className="stage-head">
            <div className="row" style={{ gap: 10 }}>
              {joined ? (
                <span className="badge badge-live">● Live</span>
              ) : (
                <span className="badge">Not joined</span>
              )}
              <span className="muted">{members.length} in room</span>
            </div>
            {!joined ? (
              <button className="btn btn-primary" onClick={joinRoom} disabled={joining}>
                {joining ? <span className="spinner" /> : '🎙️ Join voice'}
              </button>
            ) : (
              <button className="btn btn-danger" onClick={leaveRoom}>
                Leave room
              </button>
            )}
          </div>

          {members.length === 0 ? (
            <div className="empty" style={{ border: 'none', background: 'transparent' }}>
              <div className="empty-icon">👋</div>
              <h3>It's quiet in here</h3>
              <p>Join the voice room and invite your friends to talk.</p>
            </div>
          ) : (
            <div className="participants">
              {members.map((m) => {
                const isSpeaking = speakingIds.has(m.id) || !!m.speaking;
                const isMe = m.id === user?.id;
                return (
                  <div key={m.id} className={`participant ${isSpeaking ? 'speaking' : ''}`}>
                    <div className="avatar-wrap">
                      <Avatar name={m.displayName} color={m.avatarColor} size="lg" />
                      {m.muted && <span className="mic-off">🔇</span>}
                    </div>
                    <div className="participant-name">
                      {m.vipLevel > 0 && <span title={m.vipName}>{m.vipBadge}</span>} {m.displayName}
                      {isMe ? ' (you)' : ''}
                    </div>
                    <div className="participant-role">
                      {m.vipLevel > 0 ? m.vipName : m.role === 'owner' ? 'Host' : 'Listener'}
                    </div>
                    {!isMe && joined && (
                      <div className="row" style={{ gap: 6 }}>
                        <button
                          className="btn btn-sm"
                          onClick={() => startCall(m)}
                          title={`Call ${m.displayName}`}
                        >
                          📞 Call
                        </button>
                        <button
                          className="btn btn-sm"
                          onClick={() => setGiftTarget(m)}
                          title={`Send a gift to ${m.displayName}`}
                        >
                          🎁 Gift
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {joined && (
            <div className="controls">
              <div className="control-item">
                <button
                  className={`control-btn ${muted ? 'danger' : 'active'}`}
                  onClick={toggleMute}
                  aria-label={muted ? 'Unmute' : 'Mute'}
                >
                  {muted ? '🔇' : '🎙️'}
                </button>
                <div className="control-label">{muted ? 'Unmute' : 'Mute'}</div>
              </div>
              <div className="control-item">
                <button className="control-btn danger" onClick={leaveRoom} aria-label="Leave room">
                  ✕
                </button>
                <div className="control-label">Leave</div>
              </div>
            </div>
          )}
        </div>

        <aside className="side-panel">
          <h3 className="section-title" style={{ fontSize: 15 }}>
            In this room
          </h3>
          {members.length === 0 ? (
            <p className="muted">No one has joined yet.</p>
          ) : (
            <div className="stack" style={{ gap: 2 }}>
              {members.map((m) => (
                <div key={m.id} className="member-row">
                  <Avatar name={m.displayName} color={m.avatarColor} size="sm" />
                  <span className="name">{m.displayName}</span>
                  {m.role === 'owner' && <span className="badge badge-accent">Host</span>}
                </div>
              ))}
            </div>
          )}
          <div className="divider" />
          <p className="muted" style={{ lineHeight: 1.6 }}>
            Audio is peer-to-peer (WebRTC). The server only relays connection signals — your voice never
            passes through it.
          </p>
        </aside>
      </div>

      {giftTarget && (
        <div className="call-overlay" onClick={() => setGiftTarget(null)}>
          <div className="call-card gift-card" onClick={(e) => e.stopPropagation()}>
            <div className="muted">Send a gift to</div>
            <div className="call-name" style={{ fontSize: 20 }}>{giftTarget.displayName}</div>
            <div className="muted" style={{ marginTop: 4 }}>Your balance: 🪙 {coins.toLocaleString()}</div>
            <div className="tabs" style={{ marginTop: 14, marginBottom: 0, justifyContent: 'center' }}>
              <button className={`tab ${giftTab === 'gifts' ? 'active' : ''}`} onClick={() => setGiftTab('gifts')}>🎁 Gifts</button>
              <button className={`tab ${giftTab === 'lucky' ? 'active' : ''}`} onClick={() => setGiftTab('lucky')}>🍀 Lucky gifts</button>
            </div>
            {giftTab === 'gifts' ? (
              <div className="gift-grid">
                {gifts.map((g) => (
                  <button
                    key={g.id}
                    className="gift-item"
                    disabled={giftBusy === g.id || coins < g.coins}
                    onClick={() => sendGift(g)}
                    title={coins < g.coins ? 'Not enough coins' : `Send ${g.name}`}
                  >
                    <span className="gift-emoji">{g.emoji}</span>
                    <span className="gift-name">{g.name}</span>
                    <span className="gift-cost">🪙 {g.coins.toLocaleString()}</span>
                  </button>
                ))}
              </div>
            ) : (
              <>
                <p className="muted" style={{ marginTop: 10 }}>Receiver wins the gift value × a random multiplier (up to x100).</p>
                <div className="gift-grid">
                  {luckyGifts.map((g) => (
                    <button
                      key={g.id}
                      className="gift-item"
                      disabled={giftBusy === g.id || coins < g.coins}
                      onClick={() => sendLucky(g)}
                      title={coins < g.coins ? 'Not enough coins' : `Send ${g.name}`}
                    >
                      <span className="gift-emoji">{g.emoji}</span>
                      <span className="gift-name">{g.name}</span>
                      <span className="gift-cost">🪙 {g.coins.toLocaleString()}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            <button className="btn btn-ghost btn-block" style={{ marginTop: 14 }} onClick={() => setGiftTarget(null)}>
              Close
            </button>
          </div>
        </div>
      )}

      {giftBanner && (
        <div className="gift-banner">
          <span className="gift-banner-emoji">{giftBanner.emoji}</span>
          <span>{giftBanner.text}</span>
        </div>
      )}

      {emojiFloats.map((e) => (
        <span key={e.id} className="emoji-float" style={{ left: `${e.left}%`, bottom: 120 }}>{e.emoji}</span>
      ))}

      {joined && emojis.length > 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="muted" style={{ marginBottom: 4 }}>Send an emoji reaction</div>
          <div className="emoji-bar">
            {emojis.map((e) => (
              <button key={e} className="emoji-btn" onClick={() => sendEmoji(e)}>{e}</button>
            ))}
          </div>
        </div>
      )}

      {call && (
        <CallOverlay
          call={call}
          onAccept={acceptCall}
          onReject={rejectCall}
          onHangUp={hangUp}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
