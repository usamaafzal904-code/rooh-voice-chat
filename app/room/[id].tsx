import Ionicons from '@expo/vector-icons/Ionicons';
import {
  RecordingPresets,
  createAudioPlayer,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card, EmptyState, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { EMOJI_GROUPS } from '@/lib/emojis';
import { formatCoins, timeAgo, uid } from '@/lib/format';
import { DEFAULT_ME, GAMES, GIFTS, SEED_ROOMS } from '@/lib/seed';
import type { ChatMsg, Room, Tx, User } from '@/lib/types';

type Panel = 'none' | 'gifts' | 'games' | 'emoji';

export default function RoomScreen() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [rooms, setRooms, roomsStatus] = usePersistentState<Room[]>('rooms', SEED_ROOMS);
  const [me, setMe] = usePersistentState<User>('me', DEFAULT_ME);
  const [messages, setMessages] = usePersistentState<ChatMsg[]>('chat', []);
  const [, setTxs] = usePersistentState<Tx[]>('transactions', []);
  const [draft, setDraft] = useState('');
  const [recording, setRecording] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [clip, setClip] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>('none');
  const [emojiGroup, setEmojiGroup] = useState(EMOJI_GROUPS[0].id);
  const [notice, setNotice] = useState<string | null>(null);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const room = useMemo(() => rooms.find((r) => r.id === id), [rooms, id]);
  const roomMessages = useMemo(
    () => messages.filter((m) => m.roomId === id).slice(-100),
    [messages, id],
  );

  async function toggleMic() {
    setMicError(null);
    try {
      if (recording) {
        await recorder.stop();
        setRecording(false);
        if (recorder.uri) setClip(recorder.uri);
        return;
      }
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setMicError('Microphone ki ijazat nahi mili. Phone settings se allow karein.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setRecording(true);
    } catch (e) {
      setRecording(false);
      setMicError(`Mic start nahi ho saka: ${String(e)}`);
    }
  }

  function playClip() {
    if (!clip) return;
    try {
      const player = createAudioPlayer({ uri: clip });
      player.play();
    } catch (e) {
      setMicError(`Playback fail: ${String(e)}`);
    }
  }

  function send() {
    const text = draft.trim();
    if (!text) return;
    setMessages((prev) => [
      ...prev,
      { id: uid('msg'), roomId: id ?? '', author: me.name, text, at: new Date().toISOString() },
    ]);
    setDraft('');
  }

  function sendGift(giftId: string) {
    const gift = GIFTS.find((g) => g.id === giftId);
    if (!gift || !room) return;
    if (me.coins < gift.price) {
      setNotice(`Coins kam hain — ${gift.name} ke liye ${formatCoins(gift.price)} coins chahiye.`);
      return;
    }
    setMe((prev) => ({ ...prev, coins: prev.coins - gift.price }));
    setRooms((prev) =>
      prev.map((r) =>
        r.id === room.id
          ? { ...r, targetProgress: Math.min(r.target, r.targetProgress + gift.price) }
          : r,
      ),
    );
    setTxs((prev) => [
      { id: uid('tx'), userName: me.name, amount: -gift.price, kind: 'gift', note: `${gift.name} → ${room.name}`, at: new Date().toISOString() },
      ...prev,
    ]);
    setMessages((prev) => [
      ...prev,
      { id: uid('msg'), roomId: room.id, author: me.name, text: `${gift.emoji} ${gift.name} bheja!`, at: new Date().toISOString() },
    ]);
    setNotice(`${gift.emoji} ${gift.name} bheja — room target mein +${formatCoins(gift.price)} coins`);
  }

  function playGame(gameId: string) {
    const game = GAMES.find((g) => g.id === gameId);
    if (!game) return;
    if (me.coins < game.entry) {
      setNotice(`Coins kam hain — ${game.name} ke liye ${formatCoins(game.entry)} coins chahiye.`);
      return;
    }
    const win = game.entry * game.multiplier;
    setMe((prev) => ({ ...prev, coins: prev.coins - game.entry + win }));
    setTxs((prev) => [
      { id: uid('tx'), userName: me.name, amount: win - game.entry, kind: 'game', note: `Game: ${game.name}`, at: new Date().toISOString() },
      ...prev,
    ]);
    setNotice(`${game.emoji} ${game.name}: entry ${formatCoins(game.entry)} → jeet ${formatCoins(win)} coins!`);
  }

  if (roomsStatus === 'loading') {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </Screen>
    );
  }

  if (!room) {
    return (
      <Screen>
        <EmptyState
          icon="alert-circle-outline"
          title="Room nahi mila"
          message="Ho sakta hai admin ne ye room delete kar diya ho."
        />
      </Screen>
    );
  }

  const pct = room.target > 0 ? Math.min(100, Math.round((room.targetProgress / room.target) * 100)) : 0;

  return (
    <Screen scroll={false}>
      <Stack.Screen options={{ title: room.name }} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          data={roomMessages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.header}>
              <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
                <Text style={[styles.roomName, { color: colors.text }]}>{room.name}</Text>
                <Text style={[styles.topic, { color: colors.muted }]}>{room.topic}</Text>
                <View style={styles.metaRow}>
                  <Ionicons name="person-circle-outline" size={15} color={colors.muted} />
                  <Text style={[styles.meta, { color: colors.muted }]}>Host: {room.hostName}</Text>
                  <Ionicons name="headset-outline" size={15} color={colors.muted} />
                  <Text style={[styles.meta, { color: colors.muted }]}>{room.listeners} sun rahe</Text>
                </View>
              </Card>

              <Card>
                <View style={styles.targetTop}>
                  <Text style={[styles.targetLabel, { color: colors.text }]}>🎯 Room target</Text>
                  <Text style={[styles.targetValue, { color: colors.primary }]}>
                    {formatCoins(room.targetProgress)} / {formatCoins(room.target)}
                  </Text>
                </View>
                <View style={[styles.bar, { backgroundColor: colors.border }]}>
                  <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: colors.primary }]} />
                </View>
                <Text style={[styles.targetReward, { color: colors.gold }]}>
                  Target poora hone par +{formatCoins(room.targetReward)} coins
                </Text>
              </Card>

              <View style={styles.seats}>
                {Array.from({ length: 8 }).map((_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.seat,
                      {
                        backgroundColor: i === 0 ? colors.primary : colors.card,
                        borderColor: i === 0 ? colors.primary : colors.border,
                      },
                    ]}>
                    <Text style={styles.seatEmoji}>{i === 0 ? '🎙️' : '🪑'}</Text>
                    <Text
                      style={[
                        styles.seatLabel,
                        { color: i === 0 ? '#FFFFFF' : colors.muted },
                      ]}>
                      {i === 0 ? room.hostName : 'Khali'}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={styles.micRow}>
                <Pressable
                  onPress={toggleMic}
                  accessibilityRole="button"
                  accessibilityLabel={recording ? 'Mic band karein' : 'Mic on karein'}
                  style={({ pressed }) => [
                    styles.mic,
                    {
                      backgroundColor: recording ? colors.danger : colors.primary,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}>
                  <Ionicons name={recording ? 'stop' : 'mic'} size={26} color="#FFFFFF" />
                </Pressable>
                <View style={styles.micText}>
                  <Text style={[styles.micTitle, { color: colors.text }]}>
                    {recording ? 'Recording…' : 'Mic on karein'}
                  </Text>
                  <Text style={[styles.micSub, { color: colors.muted }]}>
                    Aapki awaaz is phone par record hoti hai
                  </Text>
                </View>
                {clip ? (
                  <Pressable onPress={playClip} style={[styles.play, { borderColor: colors.border }]}>
                    <Ionicons name="play" size={18} color={colors.primary} />
                  </Pressable>
                ) : null}
              </View>

              {micError ? (
                <Text style={[styles.error, { color: colors.danger }]}>{micError}</Text>
              ) : null}

              {notice ? (
                <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
                  <Text style={[styles.noticeText, { color: colors.text }]}>{notice}</Text>
                </Card>
              ) : null}

              <View style={[styles.notice, { borderColor: colors.border }]}>
                <Ionicons name="information-circle-outline" size={16} color={colors.muted} />
                <Text style={[styles.noticeText, { color: colors.muted }]}>
                  Live multi-user audio ke liye ek voice server (Agora / LiveKit) chahiye. Abhi
                  mic recording aur room chat is phone par kaam karte hain.
                </Text>
              </View>

              <Text style={[styles.chatTitle, { color: colors.text }]}>Room chat</Text>
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon="chatbubbles-outline"
              title="Chat khali hai"
              message="Pehla message aap bhejein."
            />
          }
          renderItem={({ item }) => (
            <View style={[styles.msg, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.msgTop}>
                <Text style={[styles.msgAuthor, { color: colors.primary }]}>{item.author}</Text>
                <Text style={[styles.msgTime, { color: colors.muted }]}>{timeAgo(item.at)}</Text>
              </View>
              <Text style={[styles.msgText, { color: colors.text }]}>{item.text}</Text>
            </View>
          )}
        />

        {panel === 'gifts' ? (
          <View style={[styles.panel, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
            <Text style={[styles.panelTitle, { color: colors.text }]}>Gifts bhejein</Text>
            <View style={styles.panelRow}>
              {GIFTS.map((gift) => (
                <Pressable
                  key={gift.id}
                  onPress={() => sendGift(gift.id)}
                  style={[styles.gift, { borderColor: colors.border, backgroundColor: colors.background }]}>
                  <Text style={styles.giftEmoji}>{gift.emoji}</Text>
                  <Text style={[styles.giftName, { color: colors.text }]}>{gift.name}</Text>
                  <Text style={[styles.giftPrice, { color: colors.gold }]}>
                    {formatCoins(gift.price)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {panel === 'games' ? (
          <View style={[styles.panel, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
            <Text style={[styles.panelTitle, { color: colors.text }]}>Games</Text>
            <View style={styles.panelRow}>
              {GAMES.map((game) => (
                <Pressable
                  key={game.id}
                  onPress={() => playGame(game.id)}
                  style={[styles.gift, { borderColor: colors.border, backgroundColor: colors.background }]}>
                  <Text style={styles.giftEmoji}>{game.emoji}</Text>
                  <Text style={[styles.giftName, { color: colors.text }]}>{game.name}</Text>
                  <Text style={[styles.giftPrice, { color: colors.gold }]}>
                    {formatCoins(game.entry)} → {formatCoins(game.entry * game.multiplier)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {panel === 'emoji' ? (
          <View style={[styles.panel, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
            <View style={styles.emojiGroups}>
              {EMOJI_GROUPS.map((g) => (
                <Pressable
                  key={g.id}
                  onPress={() => setEmojiGroup(g.id)}
                  style={[
                    styles.emojiGroupChip,
                    {
                      backgroundColor: emojiGroup === g.id ? colors.primary : colors.background,
                      borderColor: emojiGroup === g.id ? colors.primary : colors.border,
                    },
                  ]}>
                  <Text style={[styles.emojiGroupText, { color: emojiGroup === g.id ? '#FFFFFF' : colors.muted }]}>
                    {g.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.emojiRow}>
              {(EMOJI_GROUPS.find((g) => g.id === emojiGroup) ?? EMOJI_GROUPS[0]).emojis.map((emoji) => (
                <Text
                  key={emoji}
                  onPress={() => setDraft((prev) => prev + emoji)}
                  style={styles.emojiPick}>
                  {emoji}
                </Text>
              ))}
            </View>
          </View>
        ) : null}

        <View style={[styles.toolbar, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
          <Pressable
            onPress={() => setPanel(panel === 'gifts' ? 'none' : 'gifts')}
            style={[styles.tool, { borderColor: colors.border }]}>
            <Ionicons name="gift-outline" size={20} color={colors.primary} />
            <Text style={[styles.toolText, { color: colors.muted }]}>Gifts</Text>
          </Pressable>
          <Pressable
            onPress={() => setPanel(panel === 'games' ? 'none' : 'games')}
            style={[styles.tool, { borderColor: colors.border }]}>
            <Ionicons name="game-controller-outline" size={20} color={colors.primary} />
            <Text style={[styles.toolText, { color: colors.muted }]}>Games</Text>
          </Pressable>
          <Pressable
            onPress={() => setPanel(panel === 'emoji' ? 'none' : 'emoji')}
            style={[styles.tool, { borderColor: colors.border }]}>
            <Ionicons name="happy-outline" size={20} color={colors.primary} />
            <Text style={[styles.toolText, { color: colors.muted }]}>Emoji</Text>
          </Pressable>
        </View>

        <View style={[styles.composer, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
          <View style={styles.flex}>
            <TextField
              label="Message"
              placeholder="Kuch likhein…"
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={send}
              returnKeyType="send"
            />
          </View>
          <View style={styles.sendWrap}>
            <Button title="Bhejein" onPress={send} disabled={draft.trim().length === 0} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loader: { marginTop: spacing.xl },
  list: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing.lg },
  header: { gap: spacing.md, marginBottom: spacing.sm },
  roomName: { fontSize: 20, fontWeight: '800' },
  topic: { fontSize: 13, lineHeight: 19 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  meta: { fontSize: 12, marginEnd: spacing.sm },
  targetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  targetLabel: { fontSize: 13, fontWeight: '800' },
  targetValue: { fontSize: 12, fontWeight: '800' },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  targetReward: { fontSize: 11, fontWeight: '700' },
  seats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  seat: {
    width: '23%',
    aspectRatio: 1,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  seatEmoji: { fontSize: 20 },
  seatLabel: { fontSize: 10, fontWeight: '600' },
  micRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  mic: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  micText: { flex: 1, gap: 2 },
  micTitle: { fontSize: 15, fontWeight: '700' },
  micSub: { fontSize: 12 },
  play: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: { fontSize: 13, fontWeight: '600' },
  notice: {
    flexDirection: 'row',
    gap: 6,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  noticeText: { flex: 1, fontSize: 11, lineHeight: 16 },
  chatTitle: { fontSize: 16, fontWeight: '700', marginTop: spacing.sm },
  msg: { borderWidth: 1, borderRadius: radius.md, padding: spacing.sm, gap: 2 },
  msgTop: { flexDirection: 'row', justifyContent: 'space-between' },
  msgAuthor: { fontSize: 12, fontWeight: '700' },
  msgTime: { fontSize: 10 },
  msgText: { fontSize: 14, lineHeight: 20 },
  panel: { borderTopWidth: StyleSheet.hairlineWidth, padding: spacing.sm, gap: spacing.sm },
  panelTitle: { fontSize: 13, fontWeight: '800' },
  panelRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  gift: {
    width: '30%',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  giftEmoji: { fontSize: 24 },
  giftName: { fontSize: 11, fontWeight: '700' },
  giftPrice: { fontSize: 10, fontWeight: '800' },
  toolbar: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tool: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingVertical: 6,
  },
  toolText: { fontSize: 11, fontWeight: '700' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  sendWrap: { paddingBottom: 2 },
  emojiGroups: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  emojiGroupChip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  emojiGroupText: { fontSize: 10, fontWeight: '700' },
  emojiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  emojiPick: { fontSize: 24, padding: 4 },
});
