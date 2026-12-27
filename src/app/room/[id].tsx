import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, ConfirmDialog } from '@/components/ui';
import { VerifiedTick } from '@/components/verified-tick';
import { radius, spacing, useColors } from '@/constants/theme';
import { GIFTS, formatCoins, formatNumber, type Gift } from '@/lib/catalog';
import { roleOf } from '@/lib/roles';
import { useStore } from '@/lib/store';
import type { ChatMessage, Seat } from '@/lib/types';

export default function RoomScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { rooms, setRooms, messages, setMessages, wallet, spendCoins, setWallet, setGiftLog, profile } = useStore();
  const room = rooms.find((r) => r.id === id);
  const myRole = roleOf(profile);
  const [panel, setPanel] = useState<'chat' | 'gift'>('chat');
  const [text, setText] = useState('');
  const [giftTarget, setGiftTarget] = useState<Seat | null>(null);
  const [gift, setGift] = useState<Gift | null>(null);
  const [qty, setQty] = useState(1);
  const [toast, setToast] = useState('');
  const [leave, setLeave] = useState(false);

  const roomMessages = useMemo(
    () => messages.filter((m) => m.roomId === id).slice(-60),
    [messages, id],
  );

  if (!room) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={styles.center}>
          <Text style={{ color: colors.text, fontSize: 16 }}>This room no longer exists.</Text>
          <Button title="Back" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  function pushMessage(author: string, body: string, system = false) {
    const msg: ChatMessage = {
      id: `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      roomId: room!.id, author, text: body, at: new Date().toISOString(), system,
    };
    setMessages((prev) => [...prev, msg].slice(-300));
  }

  function sendChat() {
    const body = text.trim();
    if (!body) return;
    pushMessage(profile.name || 'Me', body);
    setText('');
  }

  function takeSeat(seat: Seat) {
    if (seat.userId) return;
    setRooms((prev) => prev.map((r) => {
      if (r.id !== room!.id) return r;
      return {
        ...r,
        seats: r.seats.map((s) => {
          if (s.index === seat.index) return { ...s, userId: profile.id, name: profile.name || 'Me' };
          if (s.userId === profile.id) return { ...s, userId: null, name: '' };
          return s;
        }),
      };
    }));
    pushMessage('System', `${profile.name || 'You'} joined seat No.${seat.index + 1}`, true);
  }

  function openGift(seat: Seat) {
    if (!seat.userId) return;
    setGiftTarget(seat);
    setGift(GIFTS[0]);
    setQty(1);
  }

  function sendGift() {
    if (!gift || !giftTarget) return;
    const total = gift.price * qty;
    if (!spendCoins(total, 'gift_sent', `${gift.name} x${qty} to ${giftTarget.name}`)) {
      setToast('Not enough coins. Get coins from a Rooh Coins Agent.');
      return;
    }
    setWallet((w) => ({ ...w, charm: w.charm + gift.charm * qty }));
    setGiftLog((prev) => [{
      id: `g_${Date.now().toString(36)}`, giftId: gift.id, giftName: gift.name, emoji: gift.emoji,
      price: total, toName: giftTarget.name, roomId: room!.id, at: new Date().toISOString(),
    }, ...prev].slice(0, 200));
    pushMessage('System', `🎁 ${profile.name || 'You'} sent ${gift.name} x${qty} to ${giftTarget.name}`, true);
    setToast(`Sent ${gift.name} x${qty} to ${giftTarget.name}`);
    setGiftTarget(null);
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => setLeave(true)} hitSlop={8}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.roomName, { color: colors.text }]} numberOfLines={1}>{room.name}</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>ID: {room.id.toUpperCase()} · {room.listeners} listening</Text>
        </View>
        <View style={[styles.livePill, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
          <View style={[styles.dot, { backgroundColor: colors.success }]} />
          <Text style={{ color: colors.gold, fontSize: 12, fontWeight: '700' }}>Speaking</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
        <View style={styles.seatGrid}>
          {room.seats.map((seat) => (
            <Pressable
              key={seat.index}
              onPress={() => (seat.userId ? openGift(seat) : takeSeat(seat))}
              style={[styles.seat, { backgroundColor: colors.card, borderColor: seat.userId ? colors.gold : colors.border }]}>
              <View style={[styles.seatAvatar, { backgroundColor: colors.cardAlt }]}>
                <Text style={{ fontSize: 22 }}>{seat.userId ? '🙂' : '＋'}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Text style={[styles.seatName, { color: seat.userId ? colors.text : colors.muted }]} numberOfLines={1}>
                  {seat.userId ? seat.name : `No.${seat.index + 1}`}
                </Text>
                {seat.userId && seat.userId === profile.id && myRole.verified ? <VerifiedTick size={12} /> : null}
              </View>
              {seat.index === 0 ? <Text style={{ color: colors.gold, fontSize: 10, fontWeight: '700' }}>HOST</Text> : null}
              {seat.muted ? <Ionicons name="mic-off" size={12} color={colors.danger} /> : null}
            </Pressable>
          ))}
        </View>

        <View style={[styles.tip, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
          <Text style={{ color: colors.gold, fontSize: 12 }}>
            Tap an empty seat to sit · Tap a seated user to send a gift
          </Text>
        </View>

        <View style={styles.panelTabs}>
          {(['chat', 'gift'] as const).map((p) => (
            <Pressable
              key={p}
              onPress={() => setPanel(p)}
              style={[styles.panelTab, { backgroundColor: panel === p ? colors.primary : colors.card, borderColor: colors.border }]}>
              <Text style={{ color: panel === p ? colors.onPrimary : colors.muted, fontWeight: '700' }}>
                {p === 'chat' ? 'Chat' : 'Gift'}
              </Text>
            </Pressable>
          ))}
        </View>

        {panel === 'chat' ? (
          <View style={{ gap: spacing.sm }}>
            {roomMessages.length === 0 ? (
              <Text style={{ color: colors.muted }}>Say hello to the room 👋</Text>
            ) : (
              roomMessages.map((m) => (
                <View key={m.id} style={[styles.msg, { backgroundColor: colors.card }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <Text style={{ color: m.system ? colors.gold : colors.primary, fontWeight: '700', fontSize: 12 }}>
                      {m.author}
                    </Text>
                    {!m.system && m.author === profile.name && myRole.verified ? <VerifiedTick size={12} /> : null}
                  </View>
                  <Text style={{ color: colors.text, fontSize: 14 }}>{m.text}</Text>
                </View>
              ))
            )}
          </View>
        ) : (
          <View style={styles.giftGrid}>
            {GIFTS.map((g) => (
              <Pressable
                key={g.id}
                onPress={() => { setGift(g); setGiftTarget(room.seats.find((s) => s.userId) ?? null); }}
                style={[styles.giftCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={{ fontSize: 30 }}>{g.emoji}</Text>
                <Text style={[styles.giftName, { color: colors.text }]} numberOfLines={1}>{g.name}</Text>
                <Text style={{ color: colors.gold, fontSize: 12, fontWeight: '700' }}>{formatCoins(g.price)}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.inputBar, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Say something..."
            placeholderTextColor={colors.muted}
            style={[styles.input, { color: colors.text, backgroundColor: colors.cardAlt }]}
            onSubmitEditing={sendChat}
            returnKeyType="send"
          />
          <Pressable onPress={sendChat} style={[styles.sendBtn, { backgroundColor: colors.primary }]}>
            <Ionicons name="send" size={18} color={colors.onPrimary} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Gift sheet */}
      <Modal visible={!!giftTarget} transparent animationType="slide" onRequestClose={() => setGiftTarget(null)}>
        <Pressable style={styles.backdrop} onPress={() => setGiftTarget(null)}>
          <Pressable style={[styles.sheet, { backgroundColor: colors.card }]} onPress={() => {}}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              Send gift to {giftTarget?.name}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
              {GIFTS.map((g) => (
                <Pressable
                  key={g.id}
                  onPress={() => setGift(g)}
                  style={[styles.giftPick, {
                    backgroundColor: colors.cardAlt,
                    borderColor: gift?.id === g.id ? colors.gold : colors.border,
                  }]}>
                  <Text style={{ fontSize: 26 }}>{g.emoji}</Text>
                  <Text style={{ color: colors.text, fontSize: 11 }} numberOfLines={1}>{g.name}</Text>
                  <Text style={{ color: colors.gold, fontSize: 11 }}>{formatCoins(g.price)}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.qtyRow}>
              <Text style={{ color: colors.muted }}>Quantity</Text>
              <View style={styles.qtyControls}>
                <Pressable onPress={() => setQty((q) => Math.max(1, q - 1))} style={[styles.qtyBtn, { backgroundColor: colors.cardAlt }]}>
                  <Text style={{ color: colors.text, fontSize: 18 }}>−</Text>
                </Pressable>
                <Text style={{ color: colors.text, fontWeight: '800', minWidth: 28, textAlign: 'center' }}>{qty}</Text>
                <Pressable onPress={() => setQty((q) => Math.min(99, q + 1))} style={[styles.qtyBtn, { backgroundColor: colors.cardAlt }]}>
                  <Text style={{ color: colors.text, fontSize: 18 }}>+</Text>
                </Pressable>
              </View>
            </View>
            <Text style={{ color: colors.muted, fontSize: 12 }}>
              Balance: {formatNumber(wallet.coins)} coins · Total: {formatNumber((gift?.price ?? 0) * qty)}
            </Text>
            <Button title="Send" icon="gift-outline" onPress={sendGift} />
          </Pressable>
        </Pressable>
      </Modal>

      <ConfirmDialog
        visible={leave}
        title="Leave room?"
        message="You can come back any time."
        confirmTitle="Leave"
        cancelTitle="Stay"
        onConfirm={() => { setLeave(false); router.back(); }}
        onCancel={() => setLeave(false)}
      />

      {toast ? (
        <Pressable onPress={() => setToast('')} style={[styles.toast, { backgroundColor: colors.gold }]}>
          <Text style={{ color: colors.onPrimary, fontWeight: '700' }}>{toast}</Text>
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  roomName: { fontSize: 17, fontWeight: '800' },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  seatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  seat: { width: '23%', borderRadius: radius.md, borderWidth: 1, padding: spacing.sm, alignItems: 'center', gap: 4 },
  seatAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  seatName: { fontSize: 11, fontWeight: '600' },
  tip: { borderRadius: radius.md, borderWidth: 1, padding: spacing.sm },
  panelTabs: { flexDirection: 'row', gap: spacing.sm },
  panelTab: { paddingHorizontal: spacing.md, height: 34, borderRadius: radius.pill, borderWidth: 1, justifyContent: 'center' },
  msg: { borderRadius: radius.md, padding: spacing.sm, gap: 2 },
  giftGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  giftCard: { width: '31%', borderRadius: radius.md, borderWidth: 1, padding: spacing.sm, alignItems: 'center', gap: 2 },
  giftName: { fontSize: 11, fontWeight: '600' },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, height: 42, borderRadius: radius.pill, paddingHorizontal: spacing.md, fontSize: 15 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: spacing.lg, gap: spacing.md },
  sheetTitle: { fontSize: 17, fontWeight: '800' },
  giftPick: { width: 78, borderRadius: radius.md, borderWidth: 1, padding: spacing.sm, alignItems: 'center', gap: 2 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  qtyBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', bottom: 90, left: spacing.lg, right: spacing.lg, borderRadius: radius.md, padding: spacing.md, alignItems: 'center' },
});
