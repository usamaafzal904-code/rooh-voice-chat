import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Card, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { formatCoins } from '@/lib/format';
import { SEED_ROOMS } from '@/lib/seed';
import type { Room } from '@/lib/types';

export default function DiscoverScreen() {
  const colors = useColors();
  const [rooms] = usePersistentState<Room[]>('rooms', SEED_ROOMS);
  const [query, setQuery] = useState('');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter((r) => r.name.toLowerCase().includes(q) || r.topic.toLowerCase().includes(q));
  }, [rooms, query]);

  return (
    <Screen>
      <Text style={[styles.title, { color: colors.text }]}>Discover</Text>
      <TextField
        label="Room dhoondo"
        placeholder="Naam ya topic likhein"
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
      />
      {visible.map((room) => (
        <Card key={room.id} onPress={() => router.push({ pathname: '/room/[id]', params: { id: room.id } })}>
          <View style={styles.row}>
            <View style={[styles.thumb, { backgroundColor: colors.primarySoft }]}>
              <Text style={styles.thumbEmoji}>🎙️</Text>
            </View>
            <View style={styles.info}>
              <Text style={[styles.name, { color: colors.text }]}>{room.name}</Text>
              <Text style={[styles.topic, { color: colors.muted }]} numberOfLines={1}>
                {room.topic}
              </Text>
              <Text style={[styles.meta, { color: colors.gold }]}>
                🎯 {formatCoins(room.targetProgress)} / {formatCoins(room.target)}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '900' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  thumb: { width: 52, height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  thumbEmoji: { fontSize: 24 },
  info: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '800' },
  topic: { fontSize: 12 },
  meta: { fontSize: 11, fontWeight: '700' },
});
