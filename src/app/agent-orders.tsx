import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { api, type Order } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatCoins, timeAgo } from '@/lib/store';

export default function AgentOrdersScreen() {
  const colors = useColors();
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ orders: Order[] }>('/api/agent/orders');
      setOrders(res.orders);
      setError(null);
    } catch (e: any) {
      setError(e?.message || 'Orders load nahi hue');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(orderId: string, action: 'confirm' | 'cancel') {
    setBusyId(orderId);
    try {
      await api.post(`/api/orders/${orderId}/${action}`);
      await load();
    } catch (e: any) {
      setError(e?.message || 'Action nahi hua');
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      data={orders}
      keyExtractor={(o) => o.id}
      ListHeaderComponent={
        <View style={{ gap: spacing.xs, marginBottom: spacing.sm }}>
          <Text style={[styles.title, { color: colors.text }]}>Coin orders</Text>
          <Text style={[styles.sub, { color: colors.muted }]}>
            Payment verify karke order confirm karein — coins user ke balance mein add ho jayenge.
          </Text>
          {error ? <Text style={{ color: colors.danger, fontSize: 12 }}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        <Text style={{ color: colors.muted, textAlign: 'center', marginTop: spacing.xl }}>
          Abhi koi order nahi.
        </Text>
      }
      renderItem={({ item }) => (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.top}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.coins, { color: colors.primary }]}>
                {formatCoins(item.coins)} coins · Rs {item.price}
              </Text>
              <Text style={[styles.meta, { color: colors.text }]}>
                {item.userName} · TID {item.tid}
              </Text>
              <Text style={[styles.time, { color: colors.muted }]}>{timeAgo(item.createdAt)}</Text>
            </View>
            <Text
              style={[
                styles.status,
                {
                  color:
                    item.status === 'confirmed'
                      ? colors.success
                      : item.status === 'cancelled'
                        ? colors.danger
                        : colors.primary,
                },
              ]}>
              {item.status === 'confirmed' ? 'Confirmed' : item.status === 'cancelled' ? 'Cancelled' : 'Pending'}
            </Text>
          </View>
          {item.status === 'pending' ? (
            <View style={styles.actions}>
              <View style={{ flex: 1 }}>
                <Button
                  title={busyId === item.id ? '…' : 'Confirm'}
                  icon="checkmark"
                  onPress={() => decide(item.id, 'confirm')}
                  disabled={busyId === item.id}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  title="Cancel"
                  variant="secondary"
                  onPress={() => decide(item.id, 'cancel')}
                  disabled={busyId === item.id}
                />
              </View>
            </View>
          ) : null}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  title: { fontSize: 20, fontWeight: '800' },
  sub: { fontSize: 12, lineHeight: 17 },
  card: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  coins: { fontSize: 14, fontWeight: '800' },
  meta: { fontSize: 12, marginTop: 2 },
  time: { fontSize: 10, marginTop: 2 },
  status: { fontSize: 11, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
