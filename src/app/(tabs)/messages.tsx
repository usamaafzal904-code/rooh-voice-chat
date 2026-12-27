import Ionicons from '@expo/vector-icons/Ionicons';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { radius, spacing, useColors } from '@/constants/theme';
import { timeAgo, useNotifications } from '@/lib/store';

const ICONS: Record<string, 'megaphone' | 'gift' | 'people' | 'receipt'> = {
  system: 'megaphone',
  reward: 'gift',
  family: 'people',
  order: 'receipt',
};

export default function MessagesScreen() {
  const colors = useColors();
  const [notifications, setNotifications] = useNotifications();

  function markRead(id: string) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <FlatList
        data={notifications}
        keyExtractor={(n) => n.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Messages</Text>
            <Text style={[styles.sub, { color: colors.muted }]}>Notices, rewards and family updates</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="chatbubbles-outline" size={40} color={colors.muted} />
            <Text style={{ color: colors.muted }}>Abhi koi message nahi.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => markRead(item.id)}
            style={[
              styles.item,
              {
                backgroundColor: colors.card,
                borderColor: item.read ? colors.border : colors.primary,
              },
            ]}>
            <View style={[styles.iconWrap, { backgroundColor: colors.cardAlt }]}>
              <Ionicons name={ICONS[item.kind] ?? 'notifications'} size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.itemTop}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>{item.title}</Text>
                <Text style={[styles.time, { color: colors.muted }]}>{timeAgo(item.at)}</Text>
              </View>
              <Text style={[styles.body, { color: colors.muted }]}>{item.body}</Text>
            </View>
            {!item.read ? <View style={[styles.dot, { backgroundColor: colors.primary }]} /> : null}
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm },
  header: { gap: 2, marginBottom: spacing.sm },
  title: { fontSize: 22, fontWeight: '800' },
  sub: { fontSize: 12 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  iconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  itemTitle: { fontSize: 14, fontWeight: '700', flex: 1 },
  time: { fontSize: 10 },
  body: { fontSize: 12, lineHeight: 17, marginTop: 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
});
