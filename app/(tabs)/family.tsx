import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Card } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { formatCoins } from '@/lib/format';
import { SEED_USERS } from '@/lib/seed';
import type { User } from '@/lib/types';

export default function FamilyScreen() {
  const colors = useColors();
  const [users] = usePersistentState<User[]>('users', SEED_USERS);

  return (
    <Screen>
      <Text style={[styles.title, { color: colors.text }]}>Family</Text>
      <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
        <Text style={[styles.sub, { color: colors.muted }]}>Family Rating League</Text>
        <Text style={[styles.big, { color: colors.gold }]}>Top families this week</Text>
      </Card>
      {users.map((u, i) => (
        <Card key={u.id}>
          <View style={styles.row}>
            <Text style={[styles.rank, { color: colors.gold }]}>#{i + 1}</Text>
            <Text style={styles.emoji}>{u.emoji}</Text>
            <View style={styles.info}>
              <Text style={[styles.name, { color: colors.text }]}>{u.name}</Text>
              <Text style={[styles.meta, { color: colors.muted }]}>ID: {u.uid}</Text>
            </View>
            <Text style={[styles.charm, { color: colors.gold }]}>{formatCoins(u.charm)}</Text>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '900' },
  sub: { fontSize: 11 },
  big: { fontSize: 18, fontWeight: '900' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rank: { fontSize: 14, fontWeight: '900', width: 28 },
  emoji: { fontSize: 26 },
  info: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '800' },
  meta: { fontSize: 11 },
  charm: { fontSize: 12, fontWeight: '800' },
});
