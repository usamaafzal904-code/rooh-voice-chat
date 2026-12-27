import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RoomCard } from '@/components/room-card';
import { radius, spacing, useColors } from '@/constants/theme';
import { api, type Room } from '@/lib/api';

const COUNTRIES = ['All', 'PK', 'IN'];

export default function DiscoverScreen() {
  const colors = useColors();
  const router = useRouter();
  const [country, setCountry] = useState('All');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ rooms: Room[] }>('/api/rooms');
      setRooms(res.rooms);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const shown = country === 'All' ? rooms : rooms.filter((r) => r.country === country);

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <FlatList
        data={shown}
        keyExtractor={(r) => r.id}
        numColumns={2}
        columnWrapperStyle={styles.col}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Discover rooms</Text>
            <View style={styles.row}>
              {COUNTRIES.map((c) => {
                const active = c === country;
                return (
                  <Pressable
                    key={c}
                    accessibilityRole="button"
                    onPress={() => setCountry(c)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.primary : colors.card,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}>
                    <Text style={[styles.chipText, { color: active ? colors.onPrimary : colors.muted }]}>
                      {c === 'All' ? 'All countries' : c}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
          ) : (
            <View style={styles.empty}>
              <Ionicons name="compass-outline" size={40} color={colors.muted} />
              <Text style={{ color: colors.muted }}>Koi room nahi mila.</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <RoomCard room={item} onPress={() => router.push(`/room/${item.id}`)} />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  col: { gap: spacing.md },
  header: { gap: spacing.sm, marginBottom: spacing.xs },
  title: { fontSize: 22, fontWeight: '800' },
  row: { flexDirection: 'row', gap: spacing.sm },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipText: { fontSize: 12, fontWeight: '700' },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
});
