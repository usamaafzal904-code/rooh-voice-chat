import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Card } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { daysLeft, formatCoins, VIP_LABEL } from '@/lib/format';
import { DEFAULT_ME } from '@/lib/seed';
import type { User } from '@/lib/types';

export default function VipScreen() {
  const colors = useColors();
  const [me] = usePersistentState<User>('me', DEFAULT_ME);
  const [daily] = usePersistentState<{ lastClaimDate: string | null; streak: number }>('demo-daily-reward', { lastClaimDate: null, streak: 0 });

  if (!me || !daily) return <Screen><ActivityIndicator color={colors.primary} style={styles.loader} /></Screen>;

  const active = me.vipTier === 'diamond' && daysLeft(me.vipUntil) > 0;
  return (
    <Screen>
      <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
        <View style={styles.row}>
          <Ionicons name="diamond" size={30} color={colors.gold} />
          <View style={styles.info}>
            <Text style={[styles.title, { color: colors.text }]}>{active ? 'VIP 3 Active' : 'VIP 3 Demo'}</Text>
            <Text style={[styles.sub, { color: colors.muted }]}>{active ? `${daysLeft(me.vipUntil)} days remaining` : 'Daily reward ke Day 3 par VIP 3 unlock hoga.'}</Text>
          </View>
        </View>
        <Text style={[styles.big, { color: colors.primary }]}>{VIP_LABEL[me.vipTier]}</Text>
      </Card>
      <Card>
        <Text style={[styles.title, { color: colors.text }]}>VIP 3 benefits</Text>
        <Text style={[styles.sub, { color: colors.text }]}>• VIP 3 profile badge</Text>
        <Text style={[styles.sub, { color: colors.text }]}>• VIP room access (demo)</Text>
        <Text style={[styles.sub, { color: colors.text }]}>• Three-day test duration</Text>
        <Text style={[styles.sub, { color: colors.muted, marginTop: spacing.sm }]}>VIP purchasing is disabled in this demo. Claim the Day 3 daily reward to activate it.</Text>
      </Card>
      <Card>
        <Text style={[styles.sub, { color: colors.muted }]}>Current demo wallet</Text>
        <Text style={[styles.big, { color: colors.primary }]}>{formatCoins(me.coins)} coins</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  info: { flex: 1, gap: 4 },
  title: { fontSize: 18, fontWeight: '800' },
  sub: { fontSize: 13, lineHeight: 20 },
  big: { fontSize: 26, fontWeight: '900', marginTop: spacing.md },
});
