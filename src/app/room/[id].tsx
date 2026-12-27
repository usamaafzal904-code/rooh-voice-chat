import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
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
import { GIFTS, SEED_ROOMS } from '@/lib/seed';
import { formatCoins, newId, useCoins, useLedger, useProfile } from '@/lib/store';
import type { Seat } from '@/lib/types';

type ChatMsg = { id: string; who: string; text: string; system?: boolean };

export default function RoomScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const room = useMemo(() => SEED_ROOMS.find((r) => r.id === id) ?? SEED_ROOMS[0], [id]);

  const [profile] = useProfile();
  const [coins, setCoins] = useCoins();
  const [, setLedger] = useLedger();

  const [seats, setSeats] = useState<Seat[]>(room.seats);
  const [onMic, setOnMic] = useState(false);
  const [muted, setMuted] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([
    { id: 'm1', who: 'system', text: `Welcome to ${room.title}`, system: true },
    { id: 'm2', who: room.hostName, text: 'Assalam o Alaikum! Mic free hai, aa jao.' },
  ]);

  const mySeat = seats.find((s) => s.name === profile.name);

  function toggleMic() {
    if (onMic) {
      setSeats((prev) => prev.map((s) => (s.name === profile.name ? { ...s, name: null } : s)));
      setOnMic(false);
      setMuted(false);
      return;
    }
    const free = seats.find((s) => !s.name);
    if (!free) {
      setMessages((m) => [
        ...m,
        { id: newId('m'), who: 'system', text: 'Saari seats bhri hain.', system: true },
      ]);
      return;
    }
    setSeats((prev) =>
      prev.map((s) => (s.index === free.index ? { ...s, name: profile.name, level: profile.level } : s)),
    );
    setOnMic(true);
  }

  function sendMessage() {
    const text = draft.trim();
    if (!text) return;
    setMessages((m) => [...m, { id: newId('m'), who: profile.name, text }]);
    setDraft('');
  }

  function sendGift(giftId: string) {
    const gift = GIFTS.find((g) => g.id === giftId);
    if (!gift) return;
    if (coins < gift.price) {
      setGiftOpen(false);
      setMessages((m) => [
        ...m,
        { id: newId('m'), who: 'system', text: 'Coins kam hain — agent se Rooh Coins lein.', system: true },
      ]);
      return;
    }
    setCoins((c) => c - gift.price);
    setLedger((l) => [
      { id: newId('l'), type: 'out', amount: gift.price, note: `Gift ${gift.name} in ${room.title}`, at: Date.now() },
      ...l,
    ]);
    setMessages((m) => [
      ...m,
      { id: newId('m'), who: 'system', text: `${profile.name} ne ${gift.emoji} ${gift.name} bheja (${gift.price} coins)`, system: true },
    ]);
    setGiftOpen(false);
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient colors={room.colors} style={styles.hero}>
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
              {room.title}
            </Text>
            <Text style={styles.roomMeta}>
              ID: {room.id} · {room.listeners} listening
            </Text>
          </View>
          <View style={styles.coinPill}>
            <Ionicons name="cash" size={13} color={colors.primary} />
            <Text style={styles.coinText}>{formatCoins(coins)}</Text>
          </View>
        </View>

        <View style={styles.seatGrid}>
          {seats.map((s) => (
            <View key={s.index} style={styles.seat}>
              <View
                style={[
                  styles.seatAvatar,
                  { borderColor: s.name ? colors.primary : 'rgba(255,255,255,0.25)' },
                  s.name === profile.name && { backgroundColor: 'rgba(242,193,78,0.25)' },
                ]}>
                {s.name ? (
                  <Text style={styles.seatInitial}>{s.name.charAt(0).toUpperCase()}</Text>
                ) : (
                  <Ionicons name="add" size={20} color="rgba(255,255,255,0.5)" />
                )}
              </View>
              <Text numberOfLines={1} style={styles.seatName}>
                {s.name ?? (s.isHost ? 'Host' : `Seat ${s.index + 1}`)}
              </Text>
              {s.isHost ? <Text style={styles.hostTag}>HOST</Text> : null}
            </View>
          ))}
        </View>
      </LinearGradient>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.chat}
          renderItem={({ item }) => (
            <Text
              style={[
                styles.msg,
                { color: item.system ? colors.primary : colors.text },
                item.system && { fontStyle: 'italic' },
              ]}>
              {item.system ? item.text : `${item.who}: ${item.text}`}
            </Text>
          )}
        />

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
            onPress={toggleMic}
            style={[
              styles.micBtn,
              { backgroundColor: onMic ? colors.danger : colors.primary },
            ]}>
            <Ionicons name={onMic ? 'mic' : 'mic-outline'} size={18} color={colors.onPrimary} />
          </Pressable>
          {onMic ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={muted ? 'Unmute' : 'Mute'}
              onPress={() => setMuted((v) => !v)}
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
  seatName: { color: 'rgba(255,255,255,0.85)', fontSize: 10, maxWidth: 70 },
  hostTag: { color: '#F2C14E', fontSize: 8, fontWeight: '800' },
  chat: { padding: spacing.md, gap: spacing.sm },
  msg: { fontSize: 13, lineHeight: 19 },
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
