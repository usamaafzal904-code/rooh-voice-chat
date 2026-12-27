import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { spacing } from '@/constants/theme';

/** Blue verified tick shown next to the owner and official manager names. */
export function VerifiedTick({ size = 14 }: { size?: number }) {
  return <Ionicons name="checkmark-circle" size={size} color="#1DA1F2" />;
}

/** Blue tick plus the role label (Owner, Country Manager, CS, BD ...). */
export function RoleBadge({ label, size = 14 }: { label: string; size?: number }) {
  if (!label) return null;
  return (
    <View style={styles.row}>
      <VerifiedTick size={size} />
      <Text style={[styles.label, { fontSize: Math.max(10, size - 3) }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  label: { color: '#1DA1F2', fontWeight: '700' },
});
