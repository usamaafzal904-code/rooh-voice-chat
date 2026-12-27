import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { RTCView, type MediaStream } from 'react-native-webrtc';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, type Gift, type LuckyGift, type Room, type RoomMember } from '../lib/api';
import { useAuth } from '../lib/auth';
import { getSocket } from '../lib/socket';
import { VoiceEngine } from '../lib/voice';
import { Avatar, Button, styles } from '../components/ui';
import { colors, radius } from '../theme';

type Props = NativeStackScreenProps<any, 'VoiceRoom'>;

interface LiveMember extends RoomMember {
  muted?: boolean;
  speaking?: boolean;
  socketId?: string;
}

interface CallState {
  callId: string;
  peer: { id: number; displayName: string; avatarColor: string; username: string };
  direction: 'incoming' | 'outgoing';
  status: 'ringing' | 'connected';
}

export function VoiceRoomScreen({ route, navigation }: Props) {
  const { roomId } = route.params as { roomId: number; roomName?: string };
  const { user } = useAuth();

  const [room, setRoom] = useState<Room | null>(null);
  const [members, setMembers] = useState<LiveMember[]>([]);
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speakingIds, setSpeakingIds] = useState<Set<number>>(new Set());
  const [remoteStreams, setRemoteStreams] = useState<Record<number, MediaStream>>({});
  const [call, setCall] = useState<CallState | null>(null);
  const [error, setError] = useState('');
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [luckyGifts, setLuckyGifts] = useState<LuckyGift[]>([]);
  const [coins, setCoins] = useState(user?.coins ?? 0);
  const [giftTarget, setGiftTarget] = useState<LiveMember | null>(null);
  const [giftBusy, setGiftBusy] = useState('');
  const [giftBanner, setGiftBanner] = useState('');

  const engineRef = useRef<VoiceEngine | null>(null);
  const callRef = useRef<CallState | null>(null);
  callRef.current = call;

  useEffect(() => {
    api<{ gifts: Gift[]; luckyGifts: LuckyGift[]; user: { coins: number } }>('/economy/overview')
      .then((res) => {
        setGifts(res.gifts);
        setLuckyGifts(res.luckyGifts || []);
        setCoins(res.user.coins);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    api<{ room: Room; members: RoomMember[] }>(`/rooms/${roomId}`)
      .then((res) => {
        setRoom(res.room);
        setMembers(res.members.map((m) => ({ ...m, muted: false, speaking: false })));
      })
      .catch((e) => setError((e as Error).message));
  }, [roomId]);

  useEffect(() => {
    let socket: any;
    let mounted = true;

    (async () => {
      socket = await getSocket();
      if (!mounted) return;

      socket.on('room:members', (payload: { roomId: number; members: LiveMember[] }) => {
        if (payload.roomId !== roomId) return;
        setMembers((prev) => {
          const byId = new Map(prev.map((m) => [m.id, m]));
          return payload.members.map((m) => ({
            ...(byId.get(m.id) || ({} as LiveMember)),
            ...m,
            role: byId.get(m.id)?.role || 'member',
          }));
        });
      });

      socket.on('room:speaking', (payload: { roomId: number; userId: number; speaking: boolean }) => {
        if (payload.roomId !== roomId) return;
        setSpeakingIds((prev) => {
          const next = new Set(prev);
          if (payload.speaking) next.add(payload.userId);
          else next.delete(payload.userId);
          return next;
        });
      });

      socket.on('room:peer-joined', (payload: { roomId: number; userId: number }) => {
        if (payload.roomId !== roomId) return;
        engineRef.current?.onPeerJoined(payload.userId);
      });

      socket.on('call:incoming', (payload: any) => {
        if (callRef.current) return;
        setCall({ callId: payload.callId, peer: payload.from, direction: 'incoming', status: 'ringing' });
      });

      socket.on('call:accepted', (payload: { callId: string }) => {
        const c = callRef.current;
        if (!c || c.callId !== payload.callId) return;
        setCall({ ...c, status: 'connected' });
        engineRef.current?.beginCallMedia();
      });

      socket.on('call:rejected', (payload: { callId: string; reason: string }) => {
        const c = callRef.current;
        if (!c || c.callId !== payload.callId) return;
        Alert.alert('Call', payload.reason === 'busy' ? 'User is busy' : 'Call declined');
        engineRef.current?.endCall();
        setCall(null);
      });

      socket.on('call:ended', (payload: { callId: string }) => {
        const c = callRef.current;
        if (!c || c.callId !== payload.callId) return;
        engineRef.current?.endCall();
        setCall(null);
      });

      socket.on('room:gift', (payload: { roomId: number; gift: { emoji: string; name: string; fromName: string; toName?: string } }) => {
        if (payload.roomId !== roomId) return;
        setGiftBanner(
          `${payload.gift.emoji} ${payload.gift.fromName} sent ${payload.gift.name}${payload.gift.toName ? ` to ${payload.gift.toName}` : ''}`
        );
        setTimeout(() => setGiftBanner(''), 3500);
      });
    })();

    return () => {
      mounted = false;
      if (socket) {
        socket.off('room:members');
        socket.off('room:speaking');
        socket.off('room:peer-joined');
        socket.off('call:incoming');
        socket.off('call:accepted');
        socket.off('call:rejected');
        socket.off('call:ended');
        socket.off('room:gift');
      }
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [roomId]);

  const joinRoom = useCallback(async () => {
    setJoining(true);
    setError('');
    try {
      const socket = await getSocket();
      if (!engineRef.current) {
        engineRef.current = new VoiceEngine(socket, {
          onError: (m) => Alert.alert('Voice', m),
          onRemoteStream: (userId, stream) => {
            setRemoteStreams((prev) => ({ ...prev, [userId]: stream }));
          },
          onCallEnded: () => setCall(null),
        });
      }
      await engineRef.current.joinRoom(roomId);
      setJoined(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setJoining(false);
    }
  }, [roomId]);

  function leaveRoom() {
    engineRef.current?.leaveRoom();
    setJoined(false);
    setMuted(false);
    setRemoteStreams({});
    navigation.goBack();
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    engineRef.current?.setMuted(next);
  }

  async function startCall(peer: LiveMember) {
    if (!user || call) return;
    const socket = await getSocket();
    const callId = `${user.id}-${peer.id}-${Date.now()}`;
    const res = await new Promise<{ ok?: boolean; error?: string }>((resolve) => {
      socket.emit('call:invite', { toUserId: peer.id, callId }, (r: any) => resolve(r || {}));
    });
    if (res.error) {
      Alert.alert('Call', res.error);
      return;
    }
    await engineRef.current?.startCall(peer.id, callId);
    setCall({ callId, peer, direction: 'outgoing', status: 'ringing' });
  }

  async function acceptCall() {
    const c = callRef.current;
    if (!c) return;
    const socket = await getSocket();
    await engineRef.current?.acceptCall(c.peer.id, c.callId);
    socket.emit('call:accept', { callId: c.callId, toUserId: c.peer.id });
    setCall({ ...c, status: 'connected' });
  }

  async function rejectCall() {
    const c = callRef.current;
    if (!c) return;
    const socket = await getSocket();
    socket.emit('call:reject', { callId: c.callId, toUserId: c.peer.id, reason: 'declined' });
    setCall(null);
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
      const socket = await getSocket();
      socket.emit('room:lucky', {
        roomId,
        lucky: { emoji: gift.emoji, name: gift.name, multiplier: res.lucky.multiplier, payout: res.lucky.payout, toName: target.displayName },
      });
      setGiftTarget(null);
      Alert.alert('Lucky gift', `${gift.emoji} x${res.lucky.multiplier} → ${res.lucky.payout.toLocaleString()} coins`);
    } catch (e) {
      Alert.alert('Lucky gift', (e as Error).message);
    } finally {
      setGiftBusy('');
    }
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
      const socket = await getSocket();
      socket.emit('room:gift', {
        roomId,
        gift: { emoji: gift.emoji, name: gift.name, toName: target.displayName },
      });
      setGiftTarget(null);
    } catch (e) {
      Alert.alert('Gift', (e as Error).message);
    } finally {
      setGiftBusy('');
    }
  }

  async function hangUp() {
    const c = callRef.current;
    if (!c) return;
    const socket = await getSocket();
    if (c.status === 'ringing' && c.direction === 'outgoing') {
      socket.emit('call:reject', { callId: c.callId, toUserId: c.peer.id, reason: 'cancelled' });
    } else {
      socket.emit('call:end', { callId: c.callId, toUserId: c.peer.id, durationSeconds: 0 });
    }
    engineRef.current?.endCall();
    setCall(null);
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <Text style={styles.eyebrow}>{room?.isPrivate ? 'Private room' : 'Voice room'}</Text>
        <Text style={[styles.title, { marginTop: 6 }]}>{room?.name || 'Room'}</Text>
        <Text style={[styles.subtitle, { marginBottom: 18 }]}>
          {room?.description || room?.topic || 'A voice room on Rooh'}
        </Text>

        {!!error && <Text style={styles.error}>{error}</Text>}

        <View style={[styles.card, { marginBottom: 16 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <Text style={{ color: joined ? colors.success : colors.text2, fontWeight: '700', fontSize: 13 }}>
              {joined ? '● Live' : 'Not joined'} · {members.length} in room
            </Text>
            {!joined ? (
              <Button title={joining ? 'Joining…' : '🎙️ Join voice'} onPress={joinRoom} disabled={joining} />
            ) : (
              <Button title="Leave room" variant="danger" onPress={leaveRoom} />
            )}
          </View>

          {members.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 30 }}>
              <Text style={{ fontSize: 30, marginBottom: 8 }}>👋</Text>
              <Text style={{ color: colors.text, fontWeight: '700' }}>It's quiet in here</Text>
              <Text style={[styles.subtitle, { textAlign: 'center' }]}>Join the voice room and invite your friends.</Text>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {members.map((m) => {
                const isSpeaking = speakingIds.has(m.id) || !!m.speaking;
                const isMe = m.id === user?.id;
                return (
                  <View
                    key={m.id}
                    style={{
                      width: '47%',
                      alignItems: 'center',
                      padding: 14,
                      borderRadius: radius.md,
                      borderWidth: 1,
                      borderColor: isSpeaking ? 'rgba(52,211,153,0.6)' : colors.border,
                      backgroundColor: isSpeaking ? 'rgba(52,211,153,0.07)' : 'rgba(255,255,255,0.035)',
                    }}
                  >
                    <Avatar name={m.displayName} color={m.avatarColor} size={54} />
                    <Text style={{ color: colors.text, fontWeight: '600', fontSize: 13, marginTop: 8 }} numberOfLines={1}>
                      {m.displayName}
                      {isMe ? ' (you)' : ''}
                    </Text>
                    <Text style={styles.muted}>{m.role === 'owner' ? 'Host' : 'Listener'}</Text>
                    {!isMe && joined && (
                      <View style={{ flexDirection: 'row', gap: 14, marginTop: 8 }}>
                        <Pressable onPress={() => startCall(m)}>
                          <Text style={{ color: '#c4b5fd', fontWeight: '700', fontSize: 13 }}>📞 Call</Text>
                        </Pressable>
                        <Pressable onPress={() => setGiftTarget(m)}>
                          <Text style={{ color: '#fde68a', fontWeight: '700', fontSize: 13 }}>🎁 Gift</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}

          {joined && (
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 20 }}>
              <Button title={muted ? '🔇 Unmute' : '🎙️ Mute'} onPress={toggleMute} />
              <Button title="✕ Leave" variant="danger" onPress={leaveRoom} />
            </View>
          )}
        </View>

        <Text style={styles.muted}>
          Audio is peer-to-peer (WebRTC). The server only relays connection signals — your voice never passes through it.
        </Text>
      </ScrollView>

      {/* Remote audio playback */}
      {Object.entries(remoteStreams).map(([uid, stream]) => (
        <RTCView
          key={uid}
          streamURL={stream.toURL()}
          style={{ width: 0, height: 0 }}
          objectFit="cover"
        />
      ))}

      {!!giftBanner && (
        <View
          style={{
            position: 'absolute',
            top: 12,
            left: 16,
            right: 16,
            paddingVertical: 10,
            paddingHorizontal: 16,
            borderRadius: 999,
            backgroundColor: 'rgba(139,92,246,0.95)',
            alignItems: 'center',
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>{giftBanner}</Text>
        </View>
      )}

      {!!giftTarget && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(6,5,16,0.92)',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <View style={[styles.card, { maxHeight: '80%' }]}>
            <Text style={styles.muted}>Send a gift to</Text>
            <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 2 }}>
              {giftTarget.displayName}
            </Text>
            <Text style={[styles.muted, { marginTop: 4 }]}>Your balance: 🪙 {coins.toLocaleString()}</Text>
            <ScrollView style={{ marginTop: 12 }}>
              {gifts.map((g) => (
                <Pressable
                  key={g.id}
                  disabled={giftBusy === g.id || coins < g.coins}
                  onPress={() => sendGift(g)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    borderRadius: radius.sm,
                    borderWidth: 1,
                    borderColor: colors.border,
                    marginBottom: 8,
                    opacity: coins < g.coins ? 0.4 : 1,
                  }}
                >
                  <Text style={{ fontSize: 24 }}>{g.emoji}</Text>
                  <Text style={{ color: colors.text, fontWeight: '600', flex: 1 }}>{g.name}</Text>
                  <Text style={{ color: '#fde68a', fontWeight: '700' }}>🪙 {g.coins}</Text>
                </Pressable>
              ))}
            </ScrollView>
            {luckyGifts.length > 0 && (
              <>
                <Text style={[styles.muted, { marginTop: 14 }]}>🍀 Lucky gifts — receiver wins value × random multiplier</Text>
                {luckyGifts.map((g) => (
                  <Pressable
                    key={g.id}
                    disabled={giftBusy === g.id || coins < g.coins}
                    onPress={() => sendLucky(g)}
                    style={{
                      flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, marginTop: 8,
                      borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(245,196,81,0.35)',
                      backgroundColor: 'rgba(245,196,81,0.08)', opacity: giftBusy === g.id || coins < g.coins ? 0.4 : 1,
                    }}
                  >
                    <Text style={{ fontSize: 24 }}>{g.emoji}</Text>
                    <Text style={{ color: colors.text, fontWeight: '600', flex: 1 }}>{g.name}</Text>
                    <Text style={{ color: '#fde68a', fontWeight: '700' }}>🪙 {g.coins.toLocaleString()}</Text>
                  </Pressable>
                ))}
              </>
            )}
            <Button title="Close" variant="ghost" onPress={() => setGiftTarget(null)} style={{ marginTop: 8 }} />
          </View>
        </View>
      )}

      {call && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(6,5,16,0.92)',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <Avatar name={call.peer.displayName} color={call.peer.avatarColor} size={96} />
          <Text style={{ color: colors.text, fontSize: 24, fontWeight: '800', marginTop: 18 }}>{call.peer.displayName}</Text>
          <Text style={{ color: colors.text2, fontSize: 14, marginTop: 6 }}>
            {call.status === 'connected'
              ? 'Connected'
              : call.direction === 'incoming'
                ? 'Incoming voice call…'
                : 'Ringing…'}
          </Text>
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 28 }}>
            {call.direction === 'incoming' && call.status === 'ringing' ? (
              <>
                <Button title="✕ Decline" variant="danger" onPress={rejectCall} />
                <Button title="📞 Accept" onPress={acceptCall} />
              </>
            ) : (
              <Button title="✕ Hang up" variant="danger" onPress={hangUp} />
            )}
          </View>
        </View>
      )}
    </View>
  );
}
