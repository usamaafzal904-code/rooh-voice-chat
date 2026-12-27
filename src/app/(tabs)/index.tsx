import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { EmptyState } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { formatCoins } from '@/lib/catalog';
import { useStore } from '@/lib/store';
import type { Room } from '@/lib/types';

export default function PartyScreen() {
  const colors = useColors();
  const router = useRouter();
  const { rooms, wallet, status } = useStore();
  const [tab, setTab] = useState<'all' | 'mine'>('all');

  const list = useMemo(
    () => (tab === 'mine' ? rooms.filter((r) => r.mine) : rooms),
    [rooms, tab],
  );

  if (status === 'loading') {
    return (
      <Screen scroll={false}>
        <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>
      </Screen>
    );
  }
  if (status === 'error') {
    return (
      <Screen scroll={false}>
        <EmptyState icon="cloud-offline-outline" title="Could not load rooms" message="Restart the app and try again." />
      </Screen>
    );
  }

  return (
    <Screen scroll={false}>
      <View style={styles.topRow}>
        <View style={[styles.coinPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={styles.coinIcon}>🪙</Text>
          <Text style={[styles.coinText, { color: colors.gold }]}>{formatCoins(wallet.coins)}</Text>
        </View>
        <Pressable
          onPress={() => router.push('/room/new')}
          style={[styles.rechargeBtn, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
          <Text style={[styles.rechargeText, { color: colors.primary }]}>+ Room</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push('/wallet')}
          style={[styles.rechargeBtn, { backgroundColor: colors.primary }]}>
          <Text style={[styles.rechargeText, { color: colors.onPrimary }]}>Recharge</Text>
        </Pressable>
      </View>

      <View style={[styles.banner, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
        <Text style={[styles.bannerTitle, { color: colors.gold }]}>🎄 Merry Christmas Event</Text>
        <Text style={[styles.bannerSub, { color: colors.text }]}>
          Send gifts to climb the Weekly Star ranking
        </Text>
      </View>

      <View style={styles.tabs}>
        {(['all', 'mine'] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[
              styles.tab,
              { backgroundColor: tab === t ? colors.primary : colors.card, borderColor: colors.border },
            ]}>
            <Text style={{ color: tab === t ? colors.onPrimary : colors.muted, fontWeight: '700' }}>
              {t === 'all' ? 'All Rooms' : 'My Rooms'}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={list}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.xl }}
        ListEmptyComponent={
          <EmptyState
            icon="mic-off-outline"
            title="No rooms yet"
            message="Create a room and invite your friends."
            actionTitle="Create a room"
            onAction={() => router.push('/room/new')}
          />
        }
        renderItem={({ item }) => <RoomCard room={item} onPress={() => router.push(`/room/${item.id}`)} />}
      />
    </Screen>
  );
}

function RoomCard({ room, onPress }: { room: Room; onPress: () => void }) {
  const colors = useColors();
  const filled = room.seats.filter((s) => s.userId).length;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        pressed && { opacity: 0.8 },
      ]}>
      <View style={[styles.avatar, { backgroundColor: colors.cardAlt }]}>
        <Text style={{ fontSize: 26 }}>🎙️</Text>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[styles.roomName, { color: colors.text }]} numberOfLines={1}>{room.name}</Text>
        <Text style={[styles.roomTopic, { color: colors.muted }]} numberOfLines={1}>{room.topic}</Text>
        <View style={styles.metaRow}>
          <Ionicons name="people-outline" size={13} color={colors.muted} />
          <Text style={[styles.meta, { color: colors.muted }]}>{room.listeners}</Text>
          <Text style={[styles.meta, { color: colors.muted }]}>· {filled}/8 seats</Text>
          <Text style={[styles.meta, { color: colors.muted }]}>· {room.country}</Text>
        </View>
      </View>
      <View style={[styles.liveDot, { backgroundColor: colors.success }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  coinPill: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: spacing.md, height: 40,
  },
  coinIcon: { fontSize: 16 },
  coinText: { fontWeight: '800', fontSize: 15 },
  rechargeBtn: { height: 40, paddingHorizontal: spacing.md, borderRadius: radius.pill, justifyContent: 'center' },
  rechargeText: { fontWeight: '800' },
  banner: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, gap: 4 },
  bannerTitle: { fontSize: 16, fontWeight: '800' },
  bannerSub: { fontSize: 13 },
  tabs: { flexDirection: 'row', gap: spacing.sm },
  tab: { paddingHorizontal: spacing.md, height: 36, borderRadius: radius.pill, borderWidth: 1, justifyContent: 'center' },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    borderRadius: radius.lg, borderWidth: 1, padding: spacing.md,
  },
  avatar: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  roomName: { fontSize: 16, fontWeight: '700' },
  roomTopic: { fontSize: 13 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  meta: { fontSize: 12 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
});
