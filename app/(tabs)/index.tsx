import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Card, EmptyState } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { formatCoins, VIP_LABEL } from '@/lib/format';
import { DEFAULT_ME, SEED_ROOMS } from '@/lib/seed';
import type { Room, User } from '@/lib/types';

type TopTab = 'mine' | 'party' | 'events';

export default function PartyScreen() {
  const colors = useColors();
  const [rooms, , roomsStatus] = usePersistentState<Room[]>('rooms', SEED_ROOMS);
  const [me] = usePersistentState<User>('me', DEFAULT_ME);
  const [topTab, setTopTab] = useState<TopTab>('party');
  const [filter, setFilter] = useState<'popular' | 'new'>('popular');

  const visible = useMemo(() => {
    const list = rooms.filter((r) => r.isLive);
    return filter === 'new' ? [...list].reverse() : list;
  }, [rooms, filter]);

  const prizePool = 2_161_504_074;

  return (
    <Screen scroll={false}>
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.cols}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.topTabs}>
              {(['mine', 'party', 'events'] as TopTab[]).map((t) => (
                <Pressable key={t} onPress={() => setTopTab(t)} style={styles.topTab}>
                  <Text
                    style={[
                      styles.topTabText,
                      { color: topTab === t ? colors.text : colors.muted },
                    ]}>
                    {t === 'mine' ? 'Mine' : t === 'party' ? 'Party' : 'Events'}
                  </Text>
                  {topTab === t ? (
                    <View style={[styles.topTabLine, { backgroundColor: colors.gold }]} />
                  ) : null}
                </Pressable>
              ))}
              <View style={styles.flex} />
              <Ionicons name="search" size={20} color={colors.text} />
            </View>

            <View style={styles.balanceRow}>
              <Ionicons name="cash" size={16} color={colors.gold} />
              <Text style={[styles.balance, { color: colors.gold }]}>{formatCoins(me.coins)}</Text>
              <View style={[styles.vipChip, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.vipChipText, { color: colors.gold }]}>{VIP_LABEL[me.vipTier]}</Text>
              </View>
            </View>

            <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
              <Text style={[styles.poolLabel, { color: colors.muted }]}>lucky draw prize pool</Text>
              <Text style={[styles.poolValue, { color: colors.gold }]}>{formatCoins(prizePool)}</Text>
            </Card>

            <View style={styles.rankRow}>
              {[
                { label: 'Room Ranking', emoji: '🏆' },
                { label: 'CP Ranking', emoji: '💞' },
                { label: 'Family', emoji: '👨‍👩‍👧' },
              ].map((r) => (
                <Pressable
                  key={r.label}
                  onPress={() => router.push('/vip')}
                  style={[styles.rank, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Text style={styles.rankEmoji}>{r.emoji}</Text>
                  <Text style={[styles.rankLabel, { color: colors.text }]}>{r.label}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.filterRow}>
              {(['popular', 'new'] as const).map((f) => (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: filter === f ? colors.primary : colors.card,
                      borderColor: filter === f ? colors.primary : colors.border,
                    },
                  ]}>
                  <Text style={[styles.filterText, { color: filter === f ? '#FFFFFF' : colors.muted }]}>
                    {f === 'popular' ? '🔥 Popular' : 'New'}
                  </Text>
                </Pressable>
              ))}
              <View style={styles.flex} />
              <Pressable
                onPress={() => router.push('/tasks')}
                style={[styles.filterChip, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.filterText, { color: colors.text }]}>🎮 Games</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/tasks')}
                style={[styles.filterChip, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.filterText, { color: colors.text }]}>✅ Tasks</Text>
              </Pressable>
            </View>
          </View>
        }
        ListEmptyComponent={
          roomsStatus === 'loading' ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : (
            <EmptyState icon="mic-off-outline" title="Koi room live nahi" message="Apna room banayein." />
          )
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/room/[id]', params: { id: item.id } })}
            style={[styles.roomCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.roomThumb, { backgroundColor: colors.primarySoft }]}>
              <Text style={styles.roomThumbEmoji}>{item.mine ? '👑' : '🎙️'}</Text>
              <View style={[styles.liveTag, { backgroundColor: colors.primary }]}>
                <Text style={styles.liveTagText}>LIVE</Text>
              </View>
            </View>
            <Text style={[styles.roomName, { color: colors.text }]} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={[styles.roomTopic, { color: colors.muted }]} numberOfLines={1}>
              {item.topic}
            </Text>
            <View style={styles.roomMeta}>
              <Ionicons name="person" size={12} color={colors.muted} />
              <Text style={[styles.roomMetaText, { color: colors.muted }]}>{item.hostName}</Text>
              <Ionicons name="headset" size={12} color={colors.muted} />
              <Text style={[styles.roomMetaText, { color: colors.muted }]}>{item.listeners}</Text>
            </View>
            <View style={[styles.targetBar, { backgroundColor: colors.border }]}>
              <View
                style={[
                  styles.targetFill,
                  {
                    width: `${item.target > 0 ? Math.min(100, Math.round((item.targetProgress / item.target) * 100)) : 0}%`,
                    backgroundColor: colors.gold,
                  },
                ]}
              />
            </View>
            <Text style={[styles.targetText, { color: colors.gold }]} numberOfLines={1}>
              🎯 {formatCoins(item.targetProgress)} / {formatCoins(item.target)}
            </Text>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  cols: { gap: spacing.sm },
  header: { gap: spacing.md, marginBottom: spacing.xs },
  topTabs: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  topTab: { alignItems: 'center', gap: 4 },
  topTabText: { fontSize: 16, fontWeight: '800' },
  topTabLine: { height: 3, width: 24, borderRadius: 2 },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  balance: { fontSize: 18, fontWeight: '900' },
  vipChip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, marginLeft: 4 },
  vipChipText: { fontSize: 10, fontWeight: '800' },
  poolLabel: { fontSize: 11 },
  poolValue: { fontSize: 20, fontWeight: '900' },
  rankRow: { flexDirection: 'row', gap: spacing.sm },
  rank: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  rankEmoji: { fontSize: 22 },
  rankLabel: { fontSize: 10, fontWeight: '700', textAlign: 'center' },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  filterChip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
  filterText: { fontSize: 11, fontWeight: '700' },
  loader: { marginTop: spacing.xl },
  roomCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: 4,
  },
  roomThumb: {
    height: 84,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roomThumbEmoji: { fontSize: 34 },
  liveTag: { position: 'absolute', top: 6, left: 6, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  liveTagText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  roomName: { fontSize: 13, fontWeight: '800' },
  roomTopic: { fontSize: 10 },
  roomMeta: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  roomMetaText: { fontSize: 10, marginRight: 4 },
  targetBar: { height: 4, borderRadius: 2, overflow: 'hidden', marginTop: 2 },
  targetFill: { height: 4, borderRadius: 2 },
  targetText: { fontSize: 9, fontWeight: '700' },
});
