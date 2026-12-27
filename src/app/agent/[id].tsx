import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { COIN_PACKAGES, SEED_AGENTS } from '@/lib/seed';
import { formatCoins, newId, useCoins, useLedger, useOrders } from '@/lib/store';

export default function AgentScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const agent = useMemo(() => SEED_AGENTS.find((a) => a.id === id) ?? SEED_AGENTS[0], [id]);

  const [coins, setCoins] = useCoins();
  const [orders, setOrders] = useOrders();
  const [, setLedger] = useLedger();

  const [pkgId, setPkgId] = useState(COIN_PACKAGES[0].id);
  const [tid, setTid] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState(false);

  const pkg = COIN_PACKAGES.find((p) => p.id === pkgId) ?? COIN_PACKAGES[0];
  const totalCoins = pkg.coins + pkg.bonus;

  function placeOrder() {
    const clean = tid.trim();
    if (clean.length < 4) {
      setError('Transaction ID kam se kam 4 characters ka hona chahiye.');
      return;
    }
    setError(null);
    setOrders((prev) => [
      {
        id: newId('ord'),
        agentId: agent.id,
        agentName: agent.name,
        coins: totalCoins,
        price: pkg.price,
        tid: clean,
        status: 'pending',
        createdAt: Date.now(),
      },
      ...prev,
    ]);
    setTid('');
    setPlaced(true);
  }

  function confirmOrder(orderId: string) {
    const order = orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'pending') return;
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'confirmed' } : o)),
    );
    setCoins((c) => c + order.coins);
    setLedger((l) => [
      { id: newId('l'), type: 'in', amount: order.coins, note: `Agent ${order.agentName} · TID ${order.tid}`, at: Date.now() },
      ...l,
    ]);
  }

  const myOrders = orders.filter((o) => o.agentId === agent.id);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}>
      <Card>
        <View style={styles.agentHead}>
          <View style={[styles.avatar, { backgroundColor: colors.cardAlt }]}>
            <Ionicons name="person" size={26} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: colors.text }]}>{agent.name}</Text>
            <Text style={[styles.meta, { color: colors.muted }]}>
              {agent.city} · ⭐ {agent.rating} · {agent.orders} orders
            </Text>
          </View>
          <Text style={[styles.rate, { color: colors.primary }]}>Rs {agent.rate}/1k</Text>
        </View>
        <Text style={[styles.note, { color: colors.muted }]}>
          Payment bhejne ke liye neeche diye gaye number par JazzCash ya Easypaisa se paise
          bhejein, phir Transaction ID (TID) yahan darj karein.
        </Text>
      </Card>

      <Card>
        <Text style={[styles.section, { color: colors.text }]}>Payment details</Text>
        <View style={styles.payRow}>
          <Text style={[styles.payLabel, { color: colors.muted }]}>Account name</Text>
          <Text style={[styles.payValue, { color: colors.text }]}>{agent.paymentName}</Text>
        </View>
        <View style={styles.payRow}>
          <Text style={[styles.payLabel, { color: colors.muted }]}>JazzCash</Text>
          <Text style={[styles.payValue, { color: colors.text }]}>{agent.jazzcash}</Text>
        </View>
        <View style={styles.payRow}>
          <Text style={[styles.payLabel, { color: colors.muted }]}>Easypaisa</Text>
          <Text style={[styles.payValue, { color: colors.text }]}>{agent.easypaisa}</Text>
        </View>
      </Card>

      <Card>
        <Text style={[styles.section, { color: colors.text }]}>Choose a package</Text>
        <View style={styles.pkgRow}>
          {COIN_PACKAGES.map((p) => {
            const active = p.id === pkgId;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityLabel={`Select ${p.coins} coins for Rs ${p.price}`}
                onPress={() => setPkgId(p.id)}
                style={[
                  styles.pkg,
                  {
                    backgroundColor: active ? colors.primary : colors.cardAlt,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}>
                <Text style={[styles.pkgCoins, { color: active ? colors.onPrimary : colors.text }]}>
                  {formatCoins(p.coins)}
                </Text>
                <Text style={[styles.pkgPrice, { color: active ? colors.onPrimary : colors.muted }]}>
                  Rs {p.price}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.total, { color: colors.primary }]}>
          You get {formatCoins(totalCoins)} Rooh Coins for Rs {pkg.price}
        </Text>

        <TextField
          label="Transaction ID (TID)"
          value={tid}
          onChangeText={setTid}
          placeholder="e.g. 1234567890"
          autoCapitalize="characters"
          error={error}
          hint="Payment ke baad JazzCash/Easypaisa app se TID copy karein."
        />
        <Button title="Submit order" icon="checkmark-circle" onPress={placeOrder} />
        {placed ? (
          <Text style={[styles.placed, { color: colors.success }]}>
            Order darj ho gaya. Agent payment verify karega — confirm hone par neeche
            &quot;Confirm received&quot; dabayein aur coins add ho jayenge.
          </Text>
        ) : null}
      </Card>

      {myOrders.length > 0 ? (
        <Card>
          <Text style={[styles.section, { color: colors.text }]}>Orders with this agent</Text>
          {myOrders.map((o) => (
            <View key={o.id} style={[styles.order, { borderColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.orderTitle, { color: colors.text }]}>
                  {formatCoins(o.coins)} coins · Rs {o.price}
                </Text>
                <Text style={[styles.orderMeta, { color: colors.muted }]}>TID {o.tid}</Text>
              </View>
              {o.status === 'pending' ? (
                <Button title="Confirm received" onPress={() => confirmOrder(o.id)} />
              ) : (
                <Text style={[styles.status, { color: colors.success }]}>Confirmed</Text>
              )}
            </View>
          ))}
        </Card>
      ) : null}

      <Text style={[styles.footer, { color: colors.muted }]}>
        Balance: {formatCoins(coins)} Rooh Coins. App mein koi online payment gateway nahi hai —
        coins sirf agent ke through add hote hain.
      </Text>
      <Button title="Back to coins" variant="secondary" onPress={() => router.back()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  agentHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '800' },
  meta: { fontSize: 12, marginTop: 2 },
  rate: { fontSize: 13, fontWeight: '800' },
  note: { fontSize: 12, lineHeight: 18 },
  section: { fontSize: 15, fontWeight: '700' },
  payRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  payLabel: { fontSize: 13 },
  payValue: { fontSize: 14, fontWeight: '700' },
  pkgRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pkg: {
    width: '31%',
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  pkgCoins: { fontSize: 14, fontWeight: '800' },
  pkgPrice: { fontSize: 11 },
  total: { fontSize: 13, fontWeight: '700' },
  placed: { fontSize: 12, lineHeight: 18 },
  order: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
  },
  orderTitle: { fontSize: 13, fontWeight: '700' },
  orderMeta: { fontSize: 11, marginTop: 2 },
  status: { fontSize: 12, fontWeight: '800' },
  footer: { fontSize: 12, lineHeight: 18 },
});
