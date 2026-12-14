import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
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

export default function RoomsScreen() {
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

  return (
    <Screen scroll={false}>
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <Image
                source={require('../../../assets/images/icon.png')}
                style={styles.logo}
                contentFit="cover"
              />
              <View style={styles.brandText}>
                <Text style={[styles.brand, { color: colors.text }]}>ROOH Voice Chat</Text>
                <Text style={[styles.brandSub, { color: colors.muted }]}>
                  {liveCount} rooms live abhi
                </Text>
              </View>
            </View>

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
        renderItem={({ item }) => (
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
              {item.coinPerMin > 0 ? (
                <View style={[styles.tag, { borderColor: colors.primary }]}>
                  <Text style={[styles.tagText, { color: colors.primary }]}>
                    {item.coinPerMin} coin/min
                  </Text>
                </View>
              ) : null}
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  header: { gap: spacing.md, marginBottom: spacing.xs },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  logo: { width: 56, height: 56, borderRadius: 28 },
  brandText: { flex: 1, gap: 2 },
  brand: { fontSize: 22, fontWeight: '800' },
  brandSub: { fontSize: 13 },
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
});
