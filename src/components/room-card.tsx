import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, useColors } from '@/constants/theme';
import type { Room } from '@/lib/types';

type Props = {
  room: Room;
  onPress: () => void;
};

export function RoomCard({ room, onPress }: Props) {
  const colors = useColors();
  const filled = room.seats.filter((s) => s.name).length;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open room ${room.title}`}
      onPress={onPress}
      style={({ pressed }) => [styles.wrap, pressed && { opacity: 0.8 }]}>
      <LinearGradient colors={room.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.grad}>
        <View style={styles.topRow}>
          {room.tag ? (
            <View style={[styles.tag, { backgroundColor: colors.primary }]}>
              <Text style={[styles.tagText, { color: colors.onPrimary }]}>{room.tag}</Text>
            </View>
          ) : (
            <View />
          )}
          <View style={styles.listeners}>
            <Ionicons name="headset" size={12} color="#fff" />
            <Text style={styles.listenersText}>{room.listeners}</Text>
          </View>
        </View>

        <View style={styles.avatarRow}>
          {room.seats.slice(0, 3).map((s) => (
            <View key={s.index} style={[styles.avatar, { borderColor: colors.primary }]}>
              <Text style={styles.avatarText}>{s.name ? s.name.charAt(0).toUpperCase() : '·'}</Text>
            </View>
          ))}
        </View>

        <Text numberOfLines={2} style={styles.title}>
          {room.title}
        </Text>
        <Text numberOfLines={1} style={styles.host}>
          {room.hostName} · {filled}/8 seats
        </Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, borderRadius: radius.lg, overflow: 'hidden' },
  grad: { padding: spacing.md, minHeight: 168, justifyContent: 'space-between', gap: spacing.sm },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  tagText: { fontSize: 10, fontWeight: '800' },
  listeners: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  listenersText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  avatarRow: { flexDirection: 'row', gap: 6 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  title: { color: '#fff', fontSize: 15, fontWeight: '700' },
  host: { color: 'rgba(255,255,255,0.7)', fontSize: 12 },
});
