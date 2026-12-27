import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { api, type Agent, type Order } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { COIN_PACKAGES } from '@/lib/seed';
import { formatCoins, timeAgo } from '@/lib/store';

export default function AgentScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, refresh } = useAuth();

  const [agent, setAgent] = useState<Agent | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [pkgId, setPkgId] = useState(COIN_PACKAGES[0].id);
  const [tid, setTid] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [a, o] = await Promise.all([
        api.get<{ agent: Agent }>(`/api/agents/${id}`),
        api.get<{ orders: Order[] }>('/api/orders'),
      ]);
      setAgent(a.agent);
      setOrders(o.orders.filter((x) => x.agentId === id));
    } catch (e: any) {
      setError(e?.message || 'Agent load nahi hua');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const pkg = COIN_PACKAGES.find((p) => p.id === pkgId) ?? COIN_PACKAGES[0];
  const totalCoins = pkg.coins + pkg.bonus;

  async function placeOrder() {
    const clean = tid.trim();
    if (clean.length < 4) {
      setError('Transaction ID kam se kam 4 characters ka hona chahiye.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await api.post('/api/orders', { agentId: id, coins: totalCoins, tid: clean });
      setTid('');
      setPlaced(true);
      await load();
    } catch (e: any) {
      setError(e?.message || 'Order nahi hua');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!agent) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.md }}>
        <Text style={{ color: colors.danger }}>{error ?? 'Agent nahi mila'}</Text>
      </View>
    );
  }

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
        <Button
          title={busy ? 'Submitting…' : 'Submit order'}
          icon="checkmark-circle"
          onPress={placeOrder}
          disabled={busy}
        />
        {placed ? (
          <Text style={[styles.placed, { color: colors.success }]}>
            Order darj ho gaya. Agent payment verify karega — confirm hone par coins aapke balance
            mein add ho jayenge.
          </Text>
        ) : null}
      </Card>

      {orders.length > 0 ? (
        <Card>
          <Text style={[styles.section, { color: colors.text }]}>Orders with this agent</Text>
          {orders.map((o) => (
            <View key={o.id} style={[styles.order, { borderColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.orderTitle, { color: colors.text }]}>
                  {formatCoins(o.coins)} coins · Rs {o.price}
                </Text>
                <Text style={[styles.orderMeta, { color: colors.muted }]}>
                  TID {o.tid} · {timeAgo(o.createdAt)}
                </Text>
              </View>
              <Text
                style={[
                  styles.status,
                  {
                    color:
                      o.status === 'confirmed'
                        ? colors.success
                        : o.status === 'cancelled'
                          ? colors.danger
                          : colors.primary,
                  },
                ]}>
                {o.status === 'confirmed' ? 'Confirmed' : o.status === 'cancelled' ? 'Cancelled' : 'Pending'}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}

      <Text style={[styles.footer, { color: colors.muted }]}>
        Balance: {formatCoins(user?.coins ?? 0)} Rooh Coins. App mein koi online payment gateway
        nahi hai — coins sirf agent ke through add hote hain.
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
