import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card, ConfirmDialog } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { daysLeft, formatCoins, uid, VIP_LABEL } from '@/lib/format';
import { DEFAULT_ME, VIP_PLANS } from '@/lib/seed';
import type { Tx, User, VipPlan } from '@/lib/types';

export default function VipScreen() {
  const colors = useColors();
  const [me, setMe, status] = usePersistentState<User>('me', DEFAULT_ME);
  const [, setTxs] = usePersistentState<Tx[]>('transactions', []);
  const [pending, setPending] = useState<VipPlan | null>(null);
  const [error, setError] = useState<string | null>(null);

  function activate(plan: VipPlan) {
    if (me.coins < plan.price) {
      setError('Itne coins nahi hain. Pehle Coins tab se top-up karein.');
      setPending(null);
      return;
    }
    const until = new Date(Date.now() + plan.days * 86400000).toISOString();
    setMe((prev) => ({ ...prev, coins: prev.coins - plan.price, vipTier: plan.tier, vipUntil: until }));
    setTxs((prev) => [
      {
        id: uid('tx'),
        userName: me.name,
        amount: -plan.price,
        kind: 'vip',
        note: `${plan.name} VIP — ${plan.days} din`,
        at: new Date().toISOString(),
      },
      ...prev,
    ]);
    setError(null);
    setPending(null);
  }

  if (status === 'loading') {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
        <View style={styles.currentRow}>
          <Ionicons name="diamond" size={22} color={colors.gold} />
          <View style={styles.currentText}>
            <Text style={[styles.currentTitle, { color: colors.text }]}>
              {VIP_LABEL[me.vipTier]} member
            </Text>
            <Text style={[styles.currentSub, { color: colors.muted }]}>
              {me.vipTier === 'none'
                ? 'VIP le kar zyada rooms aur bonus coins payein'
                : `Baqi din: ${daysLeft(me.vipUntil)}`}
            </Text>
          </View>
          <Text style={[styles.coins, { color: colors.primary }]}>{formatCoins(me.coins)}</Text>
        </View>
      </Card>

      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

      <ScrollView contentContainerStyle={styles.plans} showsVerticalScrollIndicator={false}>
        {VIP_PLANS.map((plan) => {
          const active = me.vipTier === plan.tier;
          return (
            <Card key={plan.tier} style={active ? { borderColor: colors.primary, borderWidth: 2 } : undefined}>
              <View style={styles.planTop}>
                <Text style={[styles.planName, { color: colors.text }]}>{plan.name}</Text>
                <View style={[styles.priceTag, { backgroundColor: colors.primarySoft }]}>
                  <Text style={[styles.priceText, { color: colors.primary }]}>
                    {formatCoins(plan.price)} coins
                  </Text>
                </View>
              </View>
              <Text style={[styles.planDays, { color: colors.muted }]}>{plan.days} din ke liye</Text>
              <View style={styles.perks}>
                {plan.perks.map((perk) => (
                  <View key={perk} style={styles.perkRow}>
                    <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                    <Text style={[styles.perkText, { color: colors.text }]}>{perk}</Text>
                  </View>
                ))}
              </View>
              <Button
                title={active ? 'Dobara lein (extend)' : 'Activate karein'}
                variant={active ? 'secondary' : 'primary'}
                onPress={() => setPending(plan)}
              />
            </Card>
          );
        })}
      </ScrollView>

      <ConfirmDialog
        visible={pending !== null}
        title="VIP activate karein?"
        message={
          pending
            ? `${pending.name} VIP — ${formatCoins(pending.price)} coins kat jayenge.`
            : undefined
        }
        confirmTitle="Haan, activate"
        cancelTitle="Cancel"
        onConfirm={() => pending && activate(pending)}
        onCancel={() => setPending(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.xl },
  currentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  currentText: { flex: 1, gap: 2 },
  currentTitle: { fontSize: 16, fontWeight: '700' },
  currentSub: { fontSize: 12 },
  coins: { fontSize: 16, fontWeight: '800' },
  error: { fontSize: 13, fontWeight: '600' },
  plans: { gap: spacing.md, paddingBottom: spacing.xl },
  planTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planName: { fontSize: 19, fontWeight: '800' },
  priceTag: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.pill },
  priceText: { fontSize: 12, fontWeight: '700' },
  planDays: { fontSize: 12 },
  perks: { gap: 6, marginVertical: spacing.sm },
  perkRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  perkText: { fontSize: 14 },
});
