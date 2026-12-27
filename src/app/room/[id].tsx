import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { radius, spacing, useColors } from '@/constants/theme';
import { api, type ChatMessage, type Room } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { GIFTS } from '@/lib/seed';
import { getSocket } from '@/lib/socket';
import { formatCoins } from '@/lib/store';
import { useVoiceRoom } from '@/lib/voice';

type Participant = { socketId: string; userId: string; name: string; seat: number | null; muted: boolean };

export default function RoomScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const roomId = String(id);
  const { user, setUser } = useAuth();

  const [room, setRoom] = useState<Room | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [giftOpen, setGiftOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mySocketId, setMySocketId] = useState<string | null>(null);
  const [muted, setMutedState] = useState(false);
  const [connecting, setConnecting] = useState(true);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const socket = useMemo(() => getSocket(), []);
  const voice = useVoiceRoom(socket, roomId, mySocketId);

  const mySeat = room?.seats.find((s) => s.userId === user?.id) ?? null;
  const onMic = !!mySeat;

  // ---- socket wiring
  useEffect(() => {
    let alive = true;
    const onConnect = () => {
      if (!alive) return;
      setMySocketId(socket.id ?? null);
      socket.emit('room:join', { roomId });
    };
    const onState = (payload: { room: Room; participants: Participant[] }) => {
      if (!alive) return;
      setRoom(payload.room);
      setParticipants(payload.participants);
      setConnecting(false);
      voice.syncPeers(payload.participants.map((p) => p.socketId));
    };
    const onHistory = (payload: { messages: ChatMessage[] }) => {
      if (!alive) return;
      setMessages(payload.messages);
    };
    const onMessage = (msg: ChatMessage) => {
      if (!alive) return;
      setMessages((prev) => [...prev, msg]);
    };
    const onSystem = (payload: { text: string }) => {
      if (!alive) return;
      setMessages((prev) => [
        ...prev,
        { id: `sys_${Date.now()}_${Math.random()}`, roomId, userId: 'system', name: 'system', text: payload.text, kind: 'system', at: Date.now() },
      ]);
    };
    const onError = (payload: { error: string }) => {
      if (!alive) return;
      setError(payload.error);
    };
    const onCoins = (payload: { userId: string; coins: number }) => {
      if (!alive) return;
      if (user && payload.userId === user.id) setUser({ ...user, coins: payload.coins });
    };

    socket.on('connect', onConnect);
    socket.on('room:state', onState);
    socket.on('room:history', onHistory);
    socket.on('chat:message', onMessage);
    socket.on('room:system', onSystem);
    socket.on('room:error', onError);
    socket.on('coins:update', onCoins);

    if (socket.connected) onConnect();
    else socket.connect();

    return () => {
      alive = false;
      socket.emit('room:leave');
      socket.off('connect', onConnect);
      socket.off('room:state', onState);
      socket.off('room:history', onHistory);
      socket.off('chat:message', onMessage);
      socket.off('room:system', onSystem);
      socket.off('room:error', onError);
      socket.off('coins:update', onCoins);
      voice.leave();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, socket]);

  // ---- mic seat actions
  const takeSeat = useCallback(
    async (index: number) => {
      const ok = await voice.goLive();
      if (!ok) {
        setError('Mic permission chahiye — phone settings se allow karein.');
        return;
      }
      socket.emit('seat:take', { roomId, index });
    },
    [socket, roomId, voice],
  );

  const leaveSeat = useCallback(() => {
    socket.emit('seat:leave', { roomId });
    voice.goMuted();
    setMutedState(false);
  }, [socket, roomId, voice]);

  const toggleMute = useCallback(() => {
    const next = !muted;
    setMutedState(next);
    voice.setMuted(next);
    socket.emit('seat:mute', { roomId, muted: next });
  }, [muted, socket, roomId, voice]);

  function sendMessage() {
    const text = draft.trim();
    if (!text) return;
    socket.emit('chat:send', { roomId, text });
    setDraft('');
  }

  function sendGift(giftId: string) {
    socket.emit('gift:send', { roomId, giftId });
    setGiftOpen(false);
  }

  const seats = room?.seats ?? [];
  const listeners = room?.listeners ?? 0;

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient colors={room?.colors ?? ['#3B1D5E', '#120A1F']} style={styles.hero}>
        <View style={styles.heroTop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Leave room"
            onPress={() => router.back()}
            style={styles.iconBtn}>
            <Ionicons name="chevron-back" size={22} color="#fff" />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={styles.roomTitle}>
              {room?.title ?? 'Room'}
            </Text>
            <Text style={styles.roomMeta}>
              {listeners} listening · {participants.length} in room
              {voice.state.connectedPeers > 0 ? ` · ${voice.state.connectedPeers} voice` : ''}
            </Text>
          </View>
          <View style={styles.coinPill}>
            <Ionicons name="cash" size={13} color={colors.primary} />
            <Text style={styles.coinText}>{formatCoins(user?.coins ?? 0)}</Text>
          </View>
        </View>

        {connecting ? (
          <ActivityIndicator color="#fff" style={{ marginVertical: spacing.lg }} />
        ) : (
          <View style={styles.seatGrid}>
            {seats.map((s) => {
              const mine = s.userId === user?.id;
              return (
                <Pressable
                  key={s.index}
                  accessibilityRole="button"
                  accessibilityLabel={s.name ? `Seat ${s.index + 1} ${s.name}` : `Take seat ${s.index + 1}`}
                  onPress={() => {
                    if (mine) leaveSeat();
                    else if (!s.userId) takeSeat(s.index);
                  }}
                  style={styles.seat}>
                  <View
                    style={[
                      styles.seatAvatar,
                      { borderColor: s.name ? colors.primary : 'rgba(255,255,255,0.25)' },
                      mine && { backgroundColor: 'rgba(242,193,78,0.25)' },
                    ]}>
                    {s.name ? (
                      <Text style={styles.seatInitial}>{s.name.charAt(0).toUpperCase()}</Text>
                    ) : (
                      <Ionicons name="add" size={20} color="rgba(255,255,255,0.5)" />
                    )}
                    {s.muted ? (
                      <View style={styles.muteBadge}>
                        <Ionicons name="mic-off" size={10} color="#fff" />
                      </View>
                    ) : null}
                  </View>
                  <Text numberOfLines={1} style={styles.seatName}>
                    {s.name ?? (s.isHost ? 'Host' : `Seat ${s.index + 1}`)}
                  </Text>
                  {s.isHost ? <Text style={styles.hostTag}>HOST</Text> : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </LinearGradient>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.chat}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => (
            <Text
              style={[
                styles.msg,
                { color: item.kind === 'system' ? colors.primary : item.kind === 'gift' ? colors.primary : colors.text },
                item.kind === 'system' && { fontStyle: 'italic' },
                item.kind === 'gift' && { fontWeight: '700' },
              ]}>
              {item.kind === 'chat' ? `${item.name}: ${item.text}` : item.text}
            </Text>
          )}
        />

        {error ? (
          <Pressable onPress={() => setError(null)} style={[styles.errorBar, { backgroundColor: colors.card }]}>
            <Text style={{ color: colors.danger, fontSize: 12 }}>{error}</Text>
          </Pressable>
        ) : null}

        {giftOpen ? (
          <View style={[styles.giftBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {GIFTS.map((g) => (
              <Pressable
                key={g.id}
                accessibilityRole="button"
                accessibilityLabel={`Send ${g.name}`}
                onPress={() => sendGift(g.id)}
                style={styles.giftItem}>
                <Text style={styles.giftEmoji}>{g.emoji}</Text>
                <Text style={[styles.giftName, { color: colors.text }]}>{g.name}</Text>
                <Text style={[styles.giftPrice, { color: colors.primary }]}>{g.price}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={onMic ? 'Leave mic' : 'Take a mic seat'}
            onPress={() => {
              if (onMic) leaveSeat();
              else {
                const free = seats.find((s) => !s.userId);
                if (free) takeSeat(free.index);
                else setError('Saari seats bhri hain.');
              }
            }}
            style={[styles.micBtn, { backgroundColor: onMic ? colors.danger : colors.primary }]}>
            <Ionicons name={onMic ? 'mic' : 'mic-outline'} size={18} color={colors.onPrimary} />
          </Pressable>
          {onMic ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={muted ? 'Unmute' : 'Mute'}
              onPress={toggleMute}
              style={[styles.micBtn, { backgroundColor: colors.cardAlt }]}>
              <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={18} color={colors.text} />
            </Pressable>
          ) : null}
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Message..."
            placeholderTextColor={colors.muted}
            style={[styles.input, { color: colors.text }]}
            onSubmitEditing={sendMessage}
            returnKeyType="send"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send gift"
            onPress={() => setGiftOpen((v) => !v)}
            style={[styles.micBtn, { backgroundColor: colors.cardAlt }]}>
            <Ionicons name="gift" size={18} color={colors.primary} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            onPress={sendMessage}
            style={[styles.micBtn, { backgroundColor: colors.primary }]}>
            <Ionicons name="send" size={16} color={colors.onPrimary} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: { padding: spacing.md, paddingBottom: spacing.lg, gap: spacing.md },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roomTitle: { color: '#fff', fontSize: 16, fontWeight: '800' },
  roomMeta: { color: 'rgba(255,255,255,0.65)', fontSize: 11, marginTop: 2 },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  coinText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  seatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'space-between' },
  seat: { width: '23%', alignItems: 'center', gap: 4, marginBottom: spacing.sm },
  seatAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatInitial: { color: '#fff', fontSize: 18, fontWeight: '800' },
  muteBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FF5D5D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatName: { color: 'rgba(255,255,255,0.85)', fontSize: 10, maxWidth: 70 },
  hostTag: { color: '#F2C14E', fontSize: 8, fontWeight: '800' },
  chat: { padding: spacing.md, gap: spacing.sm },
  msg: { fontSize: 13, lineHeight: 19 },
  errorBar: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  giftBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  giftItem: { alignItems: 'center', gap: 2 },
  giftEmoji: { fontSize: 24 },
  giftName: { fontSize: 10 },
  giftPrice: { fontSize: 10, fontWeight: '700' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  micBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: { flex: 1, fontSize: 14, paddingHorizontal: spacing.sm, minHeight: 40 },
});
