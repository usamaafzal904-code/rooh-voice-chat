import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Card, EmptyState, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { formatCoins, VIP_LABEL } from '@/lib/format';
import { DEFAULT_ME, SEED_ROOMS } from '@/lib/seed';
import type { Room, User } from '@/lib/types';

export default function PartyScreen() {
  const colors = useColors();
  const [rooms, , roomsStatus] = usePersistentState<Room[]>('rooms', SEED_ROOMS);
  const [me] = usePersistentState<User>('me', DEFAULT_ME);
  const [query, setQuery] = useState('');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (r) => r.name.toLowerCase().includes(q) || r.topic.toLowerCase().includes(q),
    );
  }, [rooms, query]);

  const liveCount = rooms.filter((r) => r.isLive).length;
  const totalTarget = rooms.reduce((sum, r) => sum + r.targetProgress, 0);

  return (
    <Screen scroll={false}>
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.chips}>
              <View style={[styles.chip, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="cash" size={14} color={colors.primary} />
                <Text style={[styles.chipText, { color: colors.primary }]}>
                  {formatCoins(me.coins)} coins
                </Text>
              </View>
              <View style={[styles.chip, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="diamond" size={14} color={colors.gold} />
                <Text style={[styles.chipText, { color: colors.gold }]}>
                  {VIP_LABEL[me.vipTier]}
                </Text>
              </View>
            </View>

            <Card style={{ backgroundColor: colors.primary, borderColor: colors.primary }}>
              <Text style={styles.bannerEyebrow}>ROOH PARTY · LIVE NOW</Text>
              <Text style={styles.bannerTitle}>{liveCount} rooms live</Text>
              <Text style={styles.bannerSub}>
                Gift target pool: {formatCoins(totalTarget)} coins
              </Text>
            </Card>

            <View style={styles.quickRow}>
              <Pressable
                onPress={() => router.push('/tasks')}
                style={[styles.quick, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={styles.quickEmoji}>🎮</Text>
                <Text style={[styles.quickLabel, { color: colors.text }]}>Games</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/tasks')}
                style={[styles.quick, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={styles.quickEmoji}>✅</Text>
                <Text style={[styles.quickLabel, { color: colors.text }]}>Tasks</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/vip')}
                style={[styles.quick, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={styles.quickEmoji}>💎</Text>
                <Text style={[styles.quickLabel, { color: colors.text }]}>VIP</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/profile')}
                style={[styles.quick, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={styles.quickEmoji}>👤</Text>
                <Text style={[styles.quickLabel, { color: colors.text }]}>Me</Text>
              </Pressable>
            </View>

            <TextField
              label="Room dhoondo"
              placeholder="Naam ya topic likhein"
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
            />
          </View>
        }
        ListEmptyComponent={
          roomsStatus === 'loading' ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : (
            <EmptyState
              icon="mic-off-outline"
              title="Koi room nahi mila"
              message="Doosra naam try karein, ya admin panel se naya room banayein."
            />
          )
        }
        renderItem={({ item }) => {
          const pct = item.target > 0 ? Math.min(100, Math.round((item.targetProgress / item.target) * 100)) : 0;
          return (
            <Card onPress={() => router.push({ pathname: '/room/[id]', params: { id: item.id } })}>
              <View style={styles.roomTop}>
                <View style={styles.roomTitleWrap}>
                  <Text style={[styles.roomName, { color: colors.text }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={[styles.roomTopic, { color: colors.muted }]} numberOfLines={2}>
                    {item.topic}
                  </Text>
                </View>
                {item.isLive ? (
                  <View style={[styles.live, { backgroundColor: colors.primary }]}>
                    <Text style={styles.liveText}>LIVE</Text>
                  </View>
                ) : (
                  <View style={[styles.live, { backgroundColor: colors.border }]}>
                    <Text style={[styles.liveText, { color: colors.muted }]}>OFF</Text>
                  </View>
                )}
              </View>

              <View style={styles.roomMeta}>
                <Ionicons name="person-circle-outline" size={15} color={colors.muted} />
                <Text style={[styles.metaText, { color: colors.muted }]}>{item.hostName}</Text>
                <Ionicons name="headset-outline" size={15} color={colors.muted} />
                <Text style={[styles.metaText, { color: colors.muted }]}>{item.listeners}</Text>
                {item.vipOnly ? (
                  <View style={[styles.tag, { borderColor: colors.gold }]}>
                    <Text style={[styles.tagText, { color: colors.gold }]}>VIP only</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.targetWrap}>
                <View style={styles.targetTop}>
                  <Text style={[styles.targetLabel, { color: colors.muted }]}>
                    🎯 Room target
                  </Text>
                  <Text style={[styles.targetValue, { color: colors.primary }]}>
                    {formatCoins(item.targetProgress)} / {formatCoins(item.target)}
                  </Text>
                </View>
                <View style={[styles.bar, { backgroundColor: colors.border }]}>
                  <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: colors.primary }]} />
                </View>
                <Text style={[styles.targetReward, { color: colors.gold }]}>
                  Target poora hone par +{formatCoins(item.targetReward)} coins
                </Text>
              </View>
            </Card>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  header: { gap: spacing.md, marginBottom: spacing.xs },
  chips: { flexDirection: 'row', gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  chipText: { fontSize: 13, fontWeight: '700' },
  bannerEyebrow: { color: '#FFE4EF', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  bannerTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '900' },
  bannerSub: { color: '#FFE4EF', fontSize: 12 },
  quickRow: { flexDirection: 'row', gap: spacing.sm },
  quick: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  quickEmoji: { fontSize: 20 },
  quickLabel: { fontSize: 11, fontWeight: '700' },
  loader: { marginTop: spacing.xl },
  roomTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  roomTitleWrap: { flex: 1, gap: 4 },
  roomName: { fontSize: 17, fontWeight: '700' },
  roomTopic: { fontSize: 13, lineHeight: 19 },
  live: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  liveText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  roomMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  metaText: { fontSize: 12, marginEnd: spacing.sm },
  tag: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  tagText: { fontSize: 10, fontWeight: '700' },
  targetWrap: { gap: 4, marginTop: spacing.xs },
  targetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  targetLabel: { fontSize: 11, fontWeight: '700' },
  targetValue: { fontSize: 11, fontWeight: '800' },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  targetReward: { fontSize: 10, fontWeight: '700' },
});
