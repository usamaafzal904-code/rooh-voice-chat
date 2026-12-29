import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Card } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { useStore } from '@/lib/store';

const SHORTCUTS = [
  { icon: 'diamond-outline', label: 'VIP Noble', route: '/vip' },
  { icon: 'gift-outline', label: 'Rooh Store', route: '/store' },
  { icon: 'heart-outline', label: 'CP', route: '/cp' },
  { icon: 'people-outline', label: 'Family', route: '/family' },
  { icon: 'people-outline', label: 'Invite & Earn', route: '/invite' },
  { icon: 'storefront-outline', label: 'Coins Agent', route: '/agents' },
] as const;

export default function DiscoverScreen() {
  const colors = useColors();
  const router = useRouter();
  const { rooms } = useStore();
  const top = [...rooms].sort((a, b) => b.listeners - a.listeners).slice(0, 5);

  return (
    <Screen>
      <View style={styles.grid}>
        {SHORTCUTS.map((s) => (
          <Pressable
            key={s.label}
            onPress={() => router.push(s.route)}
            style={[styles.shortcut, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name={s.icon} size={26} color={colors.primary} />
            <Text style={[styles.shortcutLabel, { color: colors.text }]}>{s.label}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={[styles.section, { color: colors.text }]}>🔥 Weekly Star Ranking</Text>
      <Card>
        {top.map((r, i) => (
          <View key={r.id} style={styles.rankRow}>
            <Text style={[styles.rank, { color: i < 3 ? colors.gold : colors.muted }]}>{i + 1}</Text>
            <Text style={[styles.rankName, { color: colors.text }]} numberOfLines={1}>{r.name}</Text>
            <Text style={[styles.rankValue, { color: colors.muted }]}>{r.listeners} listeners</Text>
          </View>
        ))}
      </Card>

      <Text style={[styles.section, { color: colors.text }]}>🎁 Gift of the day</Text>
      <Card>
        <View style={styles.giftRow}>
          <Text style={{ fontSize: 40 }}>✈️</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.giftName, { color: colors.text }]}>Luxury Airplane</Text>
            <Text style={{ color: colors.muted }}>18,000,000 coins · 6,000 charm</Text>
          </View>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  shortcut: {
    width: '48%', borderRadius: radius.lg, borderWidth: 1, padding: spacing.md,
    alignItems: 'center', gap: spacing.sm,
  },
  shortcutLabel: { fontWeight: '700' },
  section: { fontSize: 17, fontWeight: '800', marginTop: spacing.sm },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 6 },
  rank: { width: 22, fontWeight: '800', fontSize: 16 },
  rankName: { flex: 1, fontWeight: '600' },
  rankValue: { fontSize: 12 },
  giftRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  giftName: { fontSize: 16, fontWeight: '700' },
});
