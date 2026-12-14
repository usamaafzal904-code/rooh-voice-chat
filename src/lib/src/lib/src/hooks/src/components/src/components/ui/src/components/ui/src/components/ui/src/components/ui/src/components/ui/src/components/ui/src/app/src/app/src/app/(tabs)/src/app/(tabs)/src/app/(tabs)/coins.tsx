import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card, ConfirmDialog, EmptyState } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { formatCoins, timeAgo, uid } from '@/lib/format';
import { COIN_PACKS, DEFAULT_ME } from '@/lib/seed';
import type { Tx, User } from '@/lib/types';

export default function CoinsScreen() {
  const colors = useColors();
  const [me, setMe, meStatus] = usePersistentState<User>('me', DEFAULT_ME);
  const [txs, setTxs, txStatus] = usePersistentState<Tx[]>('transactions', []);
  const [pending, setPending] = useState<{ coins: number; price: string } | null>(null);

  function addCoins(coins: number, price: string) {
    setMe((prev) => ({ ...prev, coins: prev.coins + coins }));
    setTxs((prev) => [
      {
        id: uid('tx'),
        userName: me.name,
        amount: coins,
        kind: 'topup',
        note: `Coin pack ${price}`,
        at: new Date().toISOString(),
      },
      ...prev,
    ]);
    setPending(null);
  }

  if (meStatus === 'loading' || txStatus === 'loading') {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </Screen>
    );
  }

  return (
    <Screen scroll={false}>
      <FlatList
        data={txs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={[styles.balance, { backgroundColor: colors.primary }]}>
              <Text style={styles.balanceLabel}>Aapka balance</Text>
              <View style={styles.balanceRow}>
                <Ionicons name="cash" size={26} color="#FFFFFF" />
                <Text style={styles.balanceValue}>{formatCoins(me.coins)}</Text>
              </View>
              <Text style={styles.balanceHint}>Coins se VIP, gifts aur paid rooms</Text>
            </View>

            <Text style={[styles.section, { color: colors.text }]}>Coin packs</Text>
            <View style={styles.packs}>
              {COIN_PACKS.map((pack) => (
                <Card key={pack.id} style={styles.pack}>
                  <Text style={[styles.packCoins, { color: colors.primary }]}>
                    {formatCoins(pack.coins)}
                  </Text>
                  <Text style={[styles.packLabel, { color: colors.muted }]}>coins</Text>
                  <Button
                    title={pack.price}
                    variant="secondary"
                    onPress={() => setPending({ coins: pack.coins, price: pack.price })}
                  />
                </Card>
              ))}
            </View>

            <Text style={[styles.section, { color: colors.text }]}>History</Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="receipt-outline"
            title="Abhi koi transaction nahi"
            message="Coin pack lene ke baad history yahan dikhegi."
          />
        }
        renderItem={({ item }) => (
          <Card>
            <View style={styles.txRow}>
              <View style={styles.txLeft}>
                <Text style={[styles.txNote, { color: colors.text }]}>{item.note}</Text>
                <Text style={[styles.txMeta, { color: colors.muted }]}>
                  {item.userName} · {timeAgo(item.at)}
                </Text>
              </View>
              <Text
                style={[
                  styles.txAmount,
                  { color: item.amount >= 0 ? colors.success : colors.danger },
                ]}>
                {item.amount >= 0 ? '+' : ''}
                {formatCoins(item.amount)}
              </Text>
            </View>
          </Card>
        )}
      />

      <ConfirmDialog
        visible={pending !== null}
        title="Coins add karein?"
        message={
          pending
            ? `${formatCoins(pending.coins)} coins — ${pending.price}. Ye demo top-up hai: asli payment gateway abhi jura hua nahi hai.`
            : undefined
        }
        confirmTitle="Add karein"
        cancelTitle="Cancel"
        onConfirm={() => pending && addCoins(pending.coins, pending.price)}
        onCancel={() => setPending(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  header: { gap: spacing.md },
  loader: { marginTop: spacing.xl },
  balance: { borderRadius: radius.lg, padding: spacing.lg, gap: 6 },
  balanceLabel: { color: '#FFE4EF', fontSize: 13, fontWeight: '600' },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  balanceValue: { color: '#FFFFFF', fontSize: 34, fontWeight: '800' },
  balanceHint: { color: '#FFE4EF', fontSize: 12 },
  section: { fontSize: 17, fontWeight: '700', marginTop: spacing.sm },
  packs: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pack: { width: '47%', alignItems: 'center', gap: 2 },
  packCoins: { fontSize: 22, fontWeight: '800' },
  packLabel: { fontSize: 12, marginBottom: spacing.sm },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  txLeft: { flex: 1, gap: 2 },
  txNote: { fontSize: 15, fontWeight: '600' },
  txMeta: { fontSize: 12 },
  txAmount: { fontSize: 16, fontWeight: '800' },
});
