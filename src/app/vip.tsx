import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card, ConfirmDialog } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { VIP_TIERS, formatNumber, usdToCoins } from '@/lib/catalog';
import { isVipActive, useStore } from '@/lib/store';

export default function VipScreen() {
  const colors = useColors();
  const { profile, setProfile, spendCoins } = useStore();
  const [pick, setPick] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const active = isVipActive(profile);

  function buy(level: number) {
    const tier = VIP_TIERS.find((t) => t.level === level);
    if (!tier) return;
    const cost = usdToCoins(tier.usd);
    if (!spendCoins(cost, 'vip', `${tier.name} 30 days`)) {
      setErr('Not enough coins. Get coins from a Rooh Coins Agent first.');
      setPick(null);
      return;
    }
    const until = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    setProfile((p) => ({ ...p, vipLevel: tier.level, vipUntil: until }));
    setMsg(`${tier.name} activated for 30 days.`);
    setErr(null);
    setPick(null);
  }

  return (
    <Screen>
      <Card>
        <Text style={{ color: colors.muted, fontSize: 12 }}>YOUR VIP STATUS</Text>
        <Text style={[styles.current, { color: colors.gold }]}>
          {active ? `VIP ${profile.vipLevel}` : 'Not a VIP yet'}
        </Text>
        {active ? (
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            Valid until {new Date(profile.vipUntil).toLocaleDateString()}
          </Text>
        ) : (
          <Text style={{ color: colors.muted, fontSize: 13 }}>
            VIP is bought with coins. Coins come from a Rooh Coins Agent (offline payment).
          </Text>
        )}
      </Card>

      {msg ? <Text style={{ color: colors.success, fontWeight: '700' }}>{msg}</Text> : null}
      {err ? <Text style={{ color: colors.danger, fontWeight: '600' }}>{err}</Text> : null}

      {VIP_TIERS.map((t) => (
        <Card key={t.level}>
          <View style={styles.row}>
            <View style={[styles.badge, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
              <Text style={{ color: colors.gold, fontWeight: '800' }}>VIP {t.level}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>${t.usd} / 30 days</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {formatNumber(usdToCoins(t.usd))} coins · {formatNumber(t.dailyCoins)} daily sign-in
              </Text>
            </View>
            <Pressable
              onPress={() => setPick(t.level)}
              style={[styles.buyBtn, { backgroundColor: colors.primary }]}>
              <Text style={{ color: colors.onPrimary, fontWeight: '800' }}>Buy</Text>
            </Pressable>
          </View>
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            {t.perks.join(' · ')} · +{t.bonusPct}% gift bonus
          </Text>
        </Card>
      ))}

      <ConfirmDialog
        visible={pick !== null}
        title={`Buy VIP ${pick}?`}
        message={pick ? `${formatNumber(usdToCoins(VIP_TIERS[pick - 1].usd))} coins will be deducted for 30 days.` : ''}
        confirmTitle="Buy with coins"
        cancelTitle="Cancel"
        onConfirm={() => pick && buy(pick)}
        onCancel={() => setPick(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  current: { fontSize: 26, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  badge: { borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6 },
  buyBtn: { borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 8 },
});
