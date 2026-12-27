import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { radius, spacing, useColors } from '@/constants/theme';
import { api, type Agent, type Order } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { COIN_PACKAGES } from '@/lib/seed';
import { formatCoins, timeAgo } from '@/lib/store';

export default function CoinsScreen() {
  const colors = useColors();
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [a, o] = await Promise.all([
        api.get<{ agents: Agent[] }>('/api/agents'),
        api.get<{ orders: Order[] }>('/api/orders'),
      ]);
      setAgents(a.agents);
      setOrders(o.orders);
      setError(null);
    } catch (e: any) {
      setError(e?.message || 'Data load nahi hua');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      refresh();
    }, [load, refresh]),
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <FlatList
        data={agents}
        keyExtractor={(a) => a.id}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Rooh Coins</Text>

            <View style={[styles.balance, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.balanceLabel, { color: colors.muted }]}>Your balance</Text>
              <View style={styles.balanceRow}>
                <Ionicons name="cash" size={26} color={colors.primary} />
                <Text style={[styles.balanceValue, { color: colors.text }]}>
                  {formatCoins(user?.coins ?? 0)}
                </Text>
              </View>
              <Text style={[styles.balanceNote, { color: colors.muted }]}>
                Coins sirf official Rooh Coins agents se milte hain. App mein koi online payment
                gateway nahi hai.
              </Text>
            </View>

            <Text style={[styles.section, { color: colors.text }]}>Coin packages</Text>
            <View style={styles.pkgRow}>
              {COIN_PACKAGES.map((p) => (
                <View
                  key={p.id}
                  style={[styles.pkg, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Text style={[styles.pkgCoins, { color: colors.primary }]}>
                    {formatCoins(p.coins)}
                  </Text>
                  <Text style={[styles.pkgPrice, { color: colors.text }]}>Rs {p.price}</Text>
                  {p.bonus > 0 ? (
                    <Text style={[styles.pkgBonus, { color: colors.success }]}>
                      +{formatCoins(p.bonus)} bonus
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>

            <Text style={[styles.section, { color: colors.text }]}>Rooh Coins agents</Text>
            <Text style={[styles.hint, { color: colors.muted }]}>
              Agent ko payment bhejein (JazzCash / Easypaisa), transaction ID darj karein — agent
              confirm karega aur coins aapke balance mein add ho jayenge.
            </Text>
            {error ? <Text style={{ color: colors.danger, fontSize: 12 }}>{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={
          loading ? <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} /> : null
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open agent ${item.name}`}
            onPress={() => router.push(`/agent/${item.id}`)}
            style={({ pressed }) => [
              styles.agent,
              { backgroundColor: colors.card, borderColor: colors.border },
              pressed && { opacity: 0.8 },
            ]}>
            <View style={[styles.agentAvatar, { backgroundColor: colors.cardAlt }]}>
              <Ionicons name="person" size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.agentName, { color: colors.text }]}>{item.name}</Text>
              <Text style={[styles.agentMeta, { color: colors.muted }]}>
                {item.city} · ⭐ {item.rating} · {item.orders} orders
              </Text>
              <Text style={[styles.agentRate, { color: colors.primary }]}>
                Rs {item.rate} / 1,000 coins
              </Text>
            </View>
            <View style={styles.agentRight}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: item.online ? colors.success : colors.muted },
                ]}
              />
              <Text style={[styles.onlineText, { color: item.online ? colors.success : colors.muted }]}>
                {item.online ? 'Online' : 'Offline'}
              </Text>
            </View>
          </Pressable>
        )}
        ListFooterComponent={
          orders.length > 0 ? (
            <View style={styles.orders}>
              <Text style={[styles.section, { color: colors.text }]}>Your orders</Text>
              {orders.map((o) => (
                <View
                  key={o.id}
                  style={[styles.order, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.orderTitle, { color: colors.text }]}>
                      {formatCoins(o.coins)} coins · Rs {o.price}
                    </Text>
                    <Text style={[styles.orderMeta, { color: colors.muted }]}>
                      {o.agentName} · TID {o.tid} · {timeAgo(o.createdAt)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.orderStatus,
                      {
                        color:
                          o.status === 'confirmed'
                            ? colors.success
                            : o.status === 'cancelled'
                              ? colors.danger
                              : colors.primary,
                      },
                    ]}>
                    {o.status === 'confirmed'
                      ? 'Confirmed'
                      : o.status === 'cancelled'
                        ? 'Cancelled'
                        : 'Pending'}
                  </Text>
                </View>
              ))}
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm },
  header: { gap: spacing.md, marginBottom: spacing.xs },
  title: { fontSize: 22, fontWeight: '800' },
  balance: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: spacing.md, gap: 6 },
  balanceLabel: { fontSize: 12 },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  balanceValue: { fontSize: 30, fontWeight: '800' },
  balanceNote: { fontSize: 12, lineHeight: 17 },
  section: { fontSize: 16, fontWeight: '700', marginTop: spacing.sm },
  hint: { fontSize: 12, lineHeight: 17 },
  pkgRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pkg: {
    width: '31%',
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  pkgCoins: { fontSize: 15, fontWeight: '800' },
  pkgPrice: { fontSize: 12 },
  pkgBonus: { fontSize: 10, fontWeight: '700' },
  agent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  agentAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  agentName: { fontSize: 14, fontWeight: '700' },
  agentMeta: { fontSize: 11, marginTop: 2 },
  agentRate: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  agentRight: { alignItems: 'center', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  onlineText: { fontSize: 10, fontWeight: '600' },
  orders: { gap: spacing.sm, marginTop: spacing.md },
  order: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
  },
  orderTitle: { fontSize: 13, fontWeight: '700' },
  orderMeta: { fontSize: 11, marginTop: 2 },
  orderStatus: { fontSize: 11, fontWeight: '800' },
});
