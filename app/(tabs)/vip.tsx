import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Card } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { daysLeft, formatCoins, VIP_LABEL, vipLevel } from '@/lib/format';
import { DEFAULT_ME, VIP_PLANS } from '@/lib/seed';
import type { User } from '@/lib/types';

export default function VipScreen() {
  const colors = useColors();
  const [me] = usePersistentState<User>('me', DEFAULT_ME);
  const [daily] = usePersistentState<{ lastClaimDate: string | null; streak: number }>('demo-daily-reward', { lastClaimDate: null, streak: 0 });

  if (!me || !daily) return <Screen><ActivityIndicator color={colors.primary} style={styles.loader} /></Screen>;

  const level = vipLevel(me.vipTier);
  const active = level > 0 && daysLeft(me.vipUntil) > 0;

  return (
    <Screen>
      <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
        <View style={styles.row}>
          <Ionicons name="diamond" size={30} color={colors.gold} />
          <View style={styles.info}>
            <Text style={[styles.title, { color: colors.text }]}>{active ? `${VIP_LABEL[me.vipTier]} Active` : 'VIP Demo'}</Text>
            <Text style={[styles.sub, { color: colors.muted }]}>
              {active
                ? `${daysLeft(me.vipUntil)} days remaining`
                : 'Daily reward ke Day 3 par VIP 3 unlock hoga.'}
            </Text>
          </View>
        </View>
        <Text style={[styles.big, { color: colors.primary }]}>{VIP_LABEL[me.vipTier]}</Text>
        <Text style={[styles.sub, { color: colors.muted }]}>Level {level} / 7</Text>
      </Card>

      <Card>
        <Text style={[styles.title, { color: colors.text }]}>VIP ladder (1 → 7)</Text>
        <Text style={[styles.sub, { color: colors.muted }]}>VIP 7 is the highest tier. Purchasing is disabled in this demo.</Text>
        {VIP_PLANS.map((plan) => {
          const unlocked = level >= vipLevel(plan.tier);
          return (
            <View key={plan.tier} style={[styles.plan, { borderTopColor: colors.border }]}>
              <View style={styles.planTop}>
                <Text style={[styles.planName, { color: unlocked ? colors.primary : colors.text }]}>{plan.name}</Text>
                {unlocked ? (
                  <View style={[styles.tag, { backgroundColor: colors.primarySoft }]}>
                    <Text style={[styles.tagText, { color: colors.primary }]}>Unlocked</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.sub, { color: colors.muted }]}>{plan.perks.join(' · ')}</Text>
            </View>
          );
        })}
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
  plan: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm, marginTop: spacing.sm, gap: 4 },
  planTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  planName: { fontSize: 15, fontWeight: '800' },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  tagText: { fontSize: 10, fontWeight: '800' },
});
