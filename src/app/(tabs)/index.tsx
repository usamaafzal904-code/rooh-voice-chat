import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RoomCard } from '@/components/room-card';
import { radius, spacing, useColors } from '@/constants/theme';
import { CATEGORIES, SEED_ROOMS } from '@/lib/seed';
import { formatCoins, useCoins, useProfile } from '@/lib/store';

export default function PartyScreen() {
  const colors = useColors();
  const router = useRouter();
  const [category, setCategory] = useState('Popular');
  const [coins] = useCoins();
  const [profile] = useProfile();

  const rooms = useMemo(
    () => (category === 'Popular' ? SEED_ROOMS : SEED_ROOMS.filter((r) => r.category === category)),
    [category],
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <FlatList
        data={rooms}
        keyExtractor={(r) => r.id}
        numColumns={2}
        columnWrapperStyle={styles.col}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.topBar}>
              <View>
                <Text style={[styles.brand, { color: colors.primary }]}>Rooh Voice Chat</Text>
                <Text style={[styles.hello, { color: colors.muted }]}>Hi, {profile.name}</Text>
              </View>
              <View style={styles.topRight}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open coins"
                  onPress={() => router.push('/(tabs)/coins')}
                  style={[styles.coinPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Ionicons name="cash" size={14} color={colors.primary} />
                  <Text style={[styles.coinText, { color: colors.text }]}>{formatCoins(coins)}</Text>
                </Pressable>
              </View>
            </View>

            <LinearGradient
              colors={['#5B2A86', '#2A1240']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.banner}>
              <View style={{ flex: 1 }}>
                <Text style={styles.bannerTitle}>Rooh Coins — agent se lein</Text>
                <Text style={styles.bannerSub}>
                  Koi online payment nahi. Agent ko payment bhejein, coins foran add.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/(tabs)/coins')}
                style={[styles.bannerBtn, { backgroundColor: colors.primary }]}>
                <Text style={[styles.bannerBtnText, { color: colors.onPrimary }]}>Buy</Text>
              </Pressable>
            </LinearGradient>

            <View style={styles.catRow}>
              {CATEGORIES.map((c) => {
                const active = c === category;
                return (
                  <Pressable
                    key={c}
                    accessibilityRole="button"
                    onPress={() => setCategory(c)}
                    style={[
                      styles.cat,
                      {
                        backgroundColor: active ? colors.primary : colors.card,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}>
                    <Text style={[styles.catText, { color: active ? colors.onPrimary : colors.muted }]}>
                      {c}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="mic-off-outline" size={40} color={colors.muted} />
            <Text style={[styles.emptyText, { color: colors.muted }]}>
              Is category mein abhi koi room nahi.
            </Text>
          </View>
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
  header: { gap: spacing.md, marginBottom: spacing.xs },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontSize: 20, fontWeight: '800' },
  hello: { fontSize: 12, marginTop: 2 },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  coinText: { fontSize: 13, fontWeight: '700' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
  },
  bannerTitle: { color: '#fff', fontSize: 15, fontWeight: '800' },
  bannerSub: { color: 'rgba(255,255,255,0.75)', fontSize: 12, marginTop: 4, lineHeight: 17 },
  bannerBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: radius.pill },
  bannerBtnText: { fontWeight: '800', fontSize: 13 },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  cat: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  catText: { fontSize: 12, fontWeight: '700' },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  emptyText: { fontSize: 14 },
});
