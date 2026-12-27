import Ionicons from '@expo/vector-icons/Ionicons';
import { createAgoraRtcEngine, ChannelProfileType, ClientRoleType, type IRtcEngineEventHandler } from 'react-native-agora';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  PermissionsAndroid,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getAuth } from '@react-native-firebase/auth';

import { Screen } from '@/components/screen';
import { Button, Card, EmptyState, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { EMOJI_GROUPS } from '@/lib/emojis';
import { formatCoins, timeAgo, uid } from '@/lib/format';
import { DEFAULT_ME, GAME_CENTER, GIFTS, MIC_COUNTS, ROOM_THEMES, SEED_ROOMS } from '@/lib/seed';
import type { ChatMsg, Room, Tx, User } from '@/lib/types';

type Panel = 'none' | 'gifts' | 'games' | 'emoji' | 'tools' | 'theme';

export default function RoomScreen() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [rooms, setRooms, roomsStatus] = usePersistentState<Room[]>('rooms', SEED_ROOMS);
  const [me, setMe] = usePersistentState<User>('me', DEFAULT_ME);
  const [messages, setMessages] = usePersistentState<ChatMsg[]>('chat', []);
  const [, setTxs] = usePersistentState<Tx[]>('transactions', []);
  const [draft, setDraft] = useState('');
  const [voiceJoined, setVoiceJoined] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [remoteUsers, setRemoteUsers] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const engineRef = useRef<ReturnType<typeof createAgoraRtcEngine> | null>(null);
  const [panel, setPanel] = useState<Panel>('none');
  const [emojiGroup, setEmojiGroup] = useState(EMOJI_GROUPS[0].id);
  const [notice, setNotice] = useState<string | null>(null);
  const [seatAsk, setSeatAsk] = useState<number | null>(null);
  const [mySeat, setMySeat] = useState<number | null>(null);
  const agoraAppId = process.env.EXPO_PUBLIC_AGORA_APP_ID;

  useEffect(() => {
    if (!agoraAppId) {
      setMicError('Agora App ID build mein set nahi hai. Nayi APK build karein.');
      return;
    }
    const engine = createAgoraRtcEngine();
    engineRef.current = engine;
    engine.initialize({ appId: agoraAppId });
    engine.enableAudio();
    const eventHandler: IRtcEngineEventHandler = {
      onJoinChannelSuccess: () => { setVoiceJoined(true); setVoiceMuted(false); setMicError(null); },
      onUserJoined: () => setRemoteUsers((count) => count + 1),
      onUserOffline: () => setRemoteUsers((count) => Math.max(0, count - 1)),
      onError: (code, message) => setMicError(`Agora error ${code}: ${message}`),
    };
    engine.registerEventHandler(eventHandler);
    return () => {
      try { engine.leaveChannel(); engine.unregisterEventHandler(eventHandler); engine.release(); } catch {}
      engineRef.current = null;
    };
  }, [agoraAppId]);

  const room = useMemo(() => rooms.find((r) => r.id === id), [rooms, id]);
  const roomMessages = useMemo(
    () => messages.filter((m) => m.roomId === id).slice(-100),
    [messages, id],
  );

  async function toggleMic() {
    setMicError(null);
    const engine = engineRef.current;
    if (!engine) {
      setMicError('Agora engine tayyar nahi. App ID aur APK build check karein.');
      return;
    }
    try {
      if (voiceJoined) {
        const nextMuted = !voiceMuted;
        engine.muteLocalAudioStream(nextMuted);
        setVoiceMuted(nextMuted);
        return;
      }
      const currentUser = getAuth().currentUser;
      if (!currentUser) {
        setMicError('Voice room join karne se pehle phone OTP se login karein.');
        return;
      }
      const permission = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
      if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
        setMicError('Microphone permission allow karein, phir dobara try karein.');
        return;
      }
      const idToken = await currentUser.getIdToken();
      const response = await fetch('https://asia-south1-rooh-voice-chat-e8e00.cloudfunctions.net/generateAgoraRtcToken', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ data: { roomId: String(id ?? '') } }),
      });
      const payload = await response.json();
      if (!response.ok || payload.error) {
        throw new Error(payload.error?.message || payload.message || 'Token server se token nahi mila.');
      }
      const tokenData = payload.result ?? payload.data ?? payload;
      if (!tokenData.token || !tokenData.channelName || !Number.isInteger(tokenData.uid)) {
        throw new Error('Token server ka response mukammal nahi.');
      }
      engine.setChannelProfile(ChannelProfileType.ChannelProfileCommunication);
      engine.joinChannel(tokenData.token, tokenData.channelName, tokenData.uid, {
        channelProfile: ChannelProfileType.ChannelProfileCommunication,
        clientRoleType: ClientRoleType.ClientRoleBroadcaster,
        publishMicrophoneTrack: true,
        autoSubscribeAudio: true,
        publishCameraTrack: false,
        autoSubscribeVideo: false,
      });
    } catch (error) {
      setMicError(`Live voice connect nahi hua: ${String(error)}`);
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

  function playGame(name: string, entry: number, multiplier: number, emoji: string) {
    if (me.coins < entry) {
      setNotice(`Coins kam hain — ${name} ke liye ${formatCoins(entry)} coins chahiye.`);
      return;
    }
    const win = entry * multiplier;
    setMe((prev) => ({ ...prev, coins: prev.coins - entry + win }));
    setTxs((prev) => [
      { id: uid('tx'), userName: me.name, amount: win - entry, kind: 'game', note: `Game: ${name}`, at: new Date().toISOString() },
      ...prev,
    ]);
    setNotice(`${emoji} ${name}: entry ${formatCoins(entry)} → jeet ${formatCoins(win)} coins!`);
  }

  function setRoomTheme(themeId: string) {
    if (!room) return;
    setRooms((prev) => prev.map((r) => (r.id === room.id ? { ...r, theme: themeId } : r)));
    setPanel('none');
    setNotice('Room theme badal gaya');
  }

  function setMicCount(n: number) {
    if (!room) return;
    setRooms((prev) => prev.map((r) => (r.id === room.id ? { ...r, micCount: n } : r)));
    setPanel('none');
    setNotice(`Mic seats: ${n}`);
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
        <EmptyState icon="alert-circle-outline" title="Room nahi mila" message="Ho sakta hai room delete ho gaya ho." />
      </Screen>
    );
  }

  const pct = room.target > 0 ? Math.min(100, Math.round((room.targetProgress / room.target) * 100)) : 0;
  const seats = Array.from({ length: room.micCount });

  return (
    <Screen scroll={false}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          data={roomMessages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.header}>
              <View style={styles.topBar}>
                <Pressable onPress={() => router.back()} style={styles.backBtn}>
                  <Ionicons name="chevron-back" size={22} color={colors.text} />
                </Pressable>
                <View style={styles.flex}>
                  <Text style={[styles.roomName, { color: colors.text }]} numberOfLines={1}>
                    {room.name}
                  </Text>
                  <Text style={[styles.roomId, { color: colors.muted }]}>ID: {room.roomNo}</Text>
                </View>
                <Ionicons name="share-social-outline" size={20} color={colors.text} />
                <Ionicons name="ellipsis-horizontal" size={20} color={colors.text} />
              </View>

              <View style={styles.seats}>
                {seats.map((_, i) => {
                  const isHost = i === 0;
                  const isMine = mySeat === i;
                  return (
                    <Pressable
                      key={i}
                      onPress={() => (isHost ? undefined : setSeatAsk(i))}
                      style={[
                        styles.seat,
                        {
                          backgroundColor: isHost ? colors.primary : colors.card,
                          borderColor: isMine ? colors.gold : colors.border,
                        },
                      ]}>
                      <Text style={styles.seatEmoji}>
                        {isHost ? '👑' : isMine ? me.emoji : '🪑'}
                      </Text>
                      <Text style={[styles.seatLabel, { color: isHost ? '#FFFFFF' : colors.muted }]} numberOfLines={1}>
                        {isHost ? room.hostName : isMine ? me.name : `No.${i + 1}`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
                <View style={styles.targetTop}>
                  <Text style={[styles.targetLabel, { color: colors.text }]}>🎯 Room target</Text>
                  <Text style={[styles.targetValue, { color: colors.gold }]}>
                    {formatCoins(room.targetProgress)} / {formatCoins(room.target)}
                  </Text>
                </View>
                <View style={[styles.bar, { backgroundColor: colors.border }]}>
                  <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: colors.gold }]} />
                </View>
                <Text style={[styles.targetReward, { color: colors.gold }]}>
                  Target poora hone par +{formatCoins(room.targetReward)} coins
                </Text>
              </Card>

              <View style={styles.micRow}>
                <Pressable
                  onPress={toggleMic}
                  accessibilityRole="button"
                  accessibilityLabel={!voiceJoined ? 'Live voice join karein' : voiceMuted ? 'Mic unmute karein' : 'Mic mute karein'}
                  style={({ pressed }) => [
                    styles.mic,
                    { backgroundColor: voiceJoined && !voiceMuted ? colors.danger : colors.primary, opacity: pressed ? 0.8 : 1 },
                  ]}>
                  <Ionicons name={voiceJoined && !voiceMuted ? 'mic' : 'mic-off'} size={24} color="#FFFFFF" />
                </Pressable>
                <View style={styles.micText}>
                  <Text style={[styles.micTitle, { color: colors.text }]}>
                    {!voiceJoined ? 'Live voice room join karein' : voiceMuted ? 'Mic muted' : 'Live voice connected'}
                  </Text>
                  <Text style={[styles.micSub, { color: colors.muted }]}>
                    {voiceJoined ? `${remoteUsers} doosre speakers online · recording nahi hoti` : 'Awaaz real-time mein room ke logon tak jayegi · recording nahi hoti'}
                  </Text>
                </View>
              </View>

              {micError ? <Text style={[styles.error, { color: colors.danger }]}>{micError}</Text> : null}
              {notice ? (
                <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
                  <Text style={[styles.noticeText, { color: colors.text }]}>{notice}</Text>
                </Card>
              ) : null}

              <Text style={[styles.chatTitle, { color: colors.text }]}>Chat</Text>
            </View>
          }
          ListEmptyComponent={
            <EmptyState icon="chatbubbles-outline" title="Chat khali hai" message="Pehla message aap bhejein." />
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
            <Text style={[styles.panelTitle, { color: colors.text }]}>Gifts</Text>
            <View style={styles.panelRow}>
              {GIFTS.map((gift) => (
                <Pressable
                  key={gift.id}
                  onPress={() => sendGift(gift.id)}
                  style={[styles.gift, { borderColor: colors.border, backgroundColor: colors.background }]}>
                  <Text style={styles.giftEmoji}>{gift.emoji}</Text>
                  <Text style={[styles.giftName, { color: colors.text }]}>{gift.name}</Text>
                  <Text style={[styles.giftPrice, { color: colors.gold }]}>{formatCoins(gift.price)}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {panel === 'games' ? (
          <View style={[styles.panel, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
            <Text style={[styles.panelTitle, { color: colors.text }]}>Game Center</Text>
            <View style={styles.panelRow}>
              {GAME_CENTER.map((game) => (
                <Pressable
                  key={game.id}
                  onPress={() => playGame(game.name, game.entry, game.multiplier, game.emoji)}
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
                <Text key={emoji} onPress={() => setDraft((prev) => prev + emoji)} style={styles.emojiPick}>
                  {emoji}
                </Text>
              ))}
            </View>
          </View>
        ) : null}

        {panel === 'tools' ? (
          <View style={[styles.panel, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
            <Text style={[styles.panelTitle, { color: colors.text }]}>Basic tools</Text>
            <View style={styles.panelRow}>
              {[
                { label: 'Room theme', icon: 'color-palette-outline', onPress: () => setPanel('theme') },
                { label: 'Seat', icon: 'grid-outline', onPress: () => setPanel('none') },
                { label: 'Sound', icon: 'volume-high-outline', onPress: () => setPanel('none') },
                { label: 'BGM', icon: 'musical-notes-outline', onPress: () => setPanel('none') },
                { label: 'Room mode', icon: 'options-outline', onPress: () => setPanel('none') },
                { label: 'Setting', icon: 'settings-outline', onPress: () => setPanel('none') },
              ].map((t) => (
                <Pressable
                  key={t.label}
                  onPress={t.onPress}
                  style={[styles.gift, { borderColor: colors.border, backgroundColor: colors.background }]}>
                  <Ionicons name={t.icon as never} size={22} color={colors.primary} />
                  <Text style={[styles.giftName, { color: colors.text }]}>{t.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {panel === 'theme' ? (
          <View style={[styles.panel, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
            <Text style={[styles.panelTitle, { color: colors.text }]}>Room theme</Text>
            <View style={styles.panelRow}>
              {ROOM_THEMES.map((t) => (
                <Pressable
                  key={t.id}
                  onPress={() => setRoomTheme(t.id)}
                  style={[
                    styles.gift,
                    {
                      borderColor: room.theme === t.id ? colors.gold : colors.border,
                      backgroundColor: colors.background,
                    },
                  ]}>
                  <Text style={styles.giftEmoji}>{t.emoji}</Text>
                  <Text style={[styles.giftName, { color: colors.text }]}>{t.name}</Text>
                  <Text style={[styles.giftPrice, { color: colors.gold }]}>{t.price}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={[styles.panelTitle, { color: colors.text }]}>Number of mics</Text>
            <View style={styles.panelRow}>
              {MIC_COUNTS.map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setMicCount(n)}
                  style={[
                    styles.micChip,
                    {
                      backgroundColor: room.micCount === n ? colors.primary : colors.background,
                      borderColor: room.micCount === n ? colors.primary : colors.border,
                    },
                  ]}>
                  <Text style={[styles.micChipText, { color: room.micCount === n ? '#FFFFFF' : colors.muted }]}>
                    {n}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <View style={[styles.toolbar, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
          <Pressable onPress={() => setPanel(panel === 'emoji' ? 'none' : 'emoji')} style={styles.tool}>
            <Ionicons name="happy-outline" size={22} color={colors.gold} />
          </Pressable>
          <Pressable onPress={() => setPanel(panel === 'gifts' ? 'none' : 'gifts')} style={styles.tool}>
            <Ionicons name="gift-outline" size={22} color={colors.gold} />
          </Pressable>
          <Pressable onPress={() => setPanel(panel === 'games' ? 'none' : 'games')} style={styles.tool}>
            <Ionicons name="game-controller-outline" size={22} color={colors.gold} />
          </Pressable>
          <Pressable onPress={() => setPanel(panel === 'tools' ? 'none' : 'tools')} style={styles.tool}>
            <Ionicons name="apps-outline" size={22} color={colors.gold} />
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

      <Modal visible={seatAsk !== null} transparent animationType="fade" onRequestClose={() => setSeatAsk(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalPanel, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Convert to apply for microphone seat?</Text>
            <Text style={[styles.modalSub, { color: colors.muted }]}>Application is required for microphone</Text>
            <View style={styles.modalActions}>
              <View style={styles.flex}>
                <Button title="Cancel" variant="secondary" onPress={() => setSeatAsk(null)} />
              </View>
              <View style={styles.flex}>
                <Button
                  title="Confirm"
                  onPress={() => {
                    setMySeat(seatAsk);
                    setSeatAsk(null);
                    setNotice('Mic seat mil gayi — mic on karein');
                  }}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loader: { marginTop: spacing.xl },
  list: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing.lg },
  header: { gap: spacing.md, marginBottom: spacing.sm },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backBtn: { padding: 2 },
  roomName: { fontSize: 17, fontWeight: '900' },
  roomId: { fontSize: 11 },
  seats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  seat: {
    width: '18%',
    aspectRatio: 0.9,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  seatEmoji: { fontSize: 18 },
  seatLabel: { fontSize: 9, fontWeight: '600' },
  targetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  targetLabel: { fontSize: 13, fontWeight: '800' },
  targetValue: { fontSize: 12, fontWeight: '800' },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  targetReward: { fontSize: 11, fontWeight: '700' },
  micRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  mic: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  micText: { flex: 1, gap: 2 },
  micTitle: { fontSize: 14, fontWeight: '700' },
  micSub: { fontSize: 11 },
  error: { fontSize: 13, fontWeight: '600' },
  noticeText: { fontSize: 12, lineHeight: 17 },
  chatTitle: { fontSize: 15, fontWeight: '800', marginTop: spacing.sm },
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
  giftName: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  giftPrice: { fontSize: 10, fontWeight: '800' },
  micChip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 6 },
  micChipText: { fontSize: 12, fontWeight: '800' },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tool: { padding: 6 },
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalPanel: { width: '100%', maxWidth: 380, borderRadius: 16, padding: spacing.lg, gap: spacing.sm },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  modalSub: { fontSize: 13 },
  modalActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
});
