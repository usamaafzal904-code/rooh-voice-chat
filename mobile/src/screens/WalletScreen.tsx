import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, type EconomyOverview, type VipLevel } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Button, styles } from '../components/ui';
import { colors, radius } from '../theme';

type Props = NativeStackScreenProps<any, 'Wallet'>;

export function WalletScreen({ navigation }: Props) {
  const { updateUser } = useAuth();
  const [data, setData] = useState<EconomyOverview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api<EconomyOverview>('/economy/overview');
      setData(res);
      updateUser(res.user);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }, [updateUser]);

  useEffect(() => {
    load();
  }, [load]);

  async function claimDaily() {
    setBusy('daily');
    try {
      const res = await api<{ amount: number; cycleDay: number }>('/economy/daily-task', { method: 'POST' });
      Alert.alert('Daily task', `+${res.amount.toLocaleString()} coins — day ${res.cycleDay}/7`);
      await load();
    } catch (e) {
      Alert.alert('Daily bonus', (e as Error).message);
    } finally {
      setBusy('');
    }
  }

  function upgrade(level: VipLevel) {
    Alert.alert('Upgrade VIP', `Upgrade to ${level.name} for ${level.priceCoins} coins (30 days)?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Upgrade',
        onPress: async () => {
          setBusy(`vip-${level.level}`);
          try {
            await api('/economy/vip/upgrade', { method: 'POST', body: JSON.stringify({ level: level.level }) });
            await load();
            Alert.alert('VIP', `You are now ${level.name} ${level.badge}`);
          } catch (e) {
            Alert.alert('VIP', (e as Error).message);
          } finally {
            setBusy('');
          }
        },
      },
    ]);
  }

  async function recharge(packageId: string) {
    setBusy(`pkg-${packageId}`);
    try {
      const res = await api<{ credited: number }>('/economy/recharge', {
        method: 'POST',
        body: JSON.stringify({ packageId }),
      });
      Alert.alert('Top-up', `+${res.credited} coins added (demo top-up — no real payment)`);
      await load();
    } catch (e) {
      Alert.alert('Top-up', (e as Error).message);
    } finally {
      setBusy('');
    }
  }

  if (!data) {
    return (
      <View style={[styles.screen, { justifyContent: 'center' }]}>
        <Text style={styles.muted}>{error || 'Loading wallet…'}</Text>
      </View>
    );
  }

  const { user, vip, packages, transactions, daily, merchants, invite } = data;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
      <Text style={styles.eyebrow}>Wallet</Text>
      <Text style={[styles.title, { marginTop: 6 }]}>Coins &amp; VIP</Text>
      <Text style={[styles.subtitle, { marginBottom: 18 }]}>
        Your balance is saved on the server and follows you to every device.
      </Text>

      {!!error && <Text style={styles.error}>{error}</Text>}

      <View style={[styles.card, { marginBottom: 14 }]}>
        <Text style={styles.muted}>Coin balance</Text>
        <Text style={{ color: '#fde68a', fontSize: 36, fontWeight: '800', marginTop: 4 }}>
          🪙 {user.coins.toLocaleString()}
        </Text>
        <Button
          title={daily.available ? `Daily task +${daily.amount.toLocaleString()}` : 'Daily task claimed ✓'}
          onPress={claimDaily}
          disabled={!daily.available || busy === 'daily'}
          style={{ marginTop: 12 }}
        />
        <Text style={[styles.muted, { marginTop: 8 }]}>Day {daily.cycleDay}/7 · 500,000 coins per day · day 7 bonus +1,000,000</Text>
        <Text style={[styles.muted, { marginTop: 10, lineHeight: 18 }]}>
          Earn: daily task, gifts received, invitations. Spend: gifts, lucky gifts, VIP 1–8.
        </Text>
      </View>

      <View style={[styles.card, { marginBottom: 18, borderColor: `${vip.info.color}55` }]}>
        <Text style={styles.muted}>Your VIP status</Text>
        <Text style={{ color: vip.info.color, fontSize: 26, fontWeight: '800', marginTop: 4 }}>
          {vip.info.badge} {vip.info.name}
        </Text>
        {!!vip.expiresAt && (
          <Text style={[styles.muted, { marginTop: 4 }]}>
            Active until {new Date(vip.expiresAt).toLocaleDateString()}
          </Text>
        )}
        <Text style={[styles.muted, { marginTop: 8 }]}>VIP points: {vip.points.toLocaleString()}</Text>
        {vip.info.perks.map((p) => (
          <Text key={p} style={{ color: colors.text2, fontSize: 13, marginTop: 6 }}>
            ✓ {p}
          </Text>
        ))}
      </View>

      <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17, marginBottom: 10 }}>VIP levels</Text>
      {vip.levels
        .filter((l) => l.level > 0)
        .map((l) => {
          const owned = vip.level >= l.level;
          const next = l.level > vip.level;
          return (
            <View
              key={l.level}
              style={[styles.card, { marginBottom: 12, borderColor: `${l.color}44` }]}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: l.color, fontSize: 17, fontWeight: '800' }}>
                  {l.badge} {l.name}
                </Text>
                {owned && <Text style={{ color: colors.success, fontSize: 12, fontWeight: '700' }}>Active</Text>}
              </View>
              <Text style={{ color: colors.text, fontWeight: '700', marginTop: 6 }}>
                🪙 {l.priceCoins.toLocaleString()} <Text style={styles.muted}>/ 30 days</Text>
              </Text>
              {l.perks.map((p) => (
                <Text key={p} style={{ color: colors.text2, fontSize: 13, marginTop: 5 }}>
                  ✓ {p}
                </Text>
              ))}
              <Button
                title={owned ? 'Unlocked' : busy === `vip-${l.level}` ? 'Buying…' : `Buy ${l.name}`}
                onPress={() => upgrade(l)}
                disabled={owned || !next || busy === `vip-${l.level}`}
                style={{ marginTop: 12 }}
              />
            </View>
          );
        })}

      <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17, marginTop: 8, marginBottom: 4 }}>
        Recharge coins
      </Text>
      <Text style={[styles.muted, { marginBottom: 10, lineHeight: 18 }]}>
        Demo top-up: coins are credited instantly and no real payment is taken. Connect a payment provider before charging money.
      </Text>
      {packages.map((p) => (
        <View key={p.id} style={[styles.card, { marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#fde68a', fontSize: 20, fontWeight: '800' }}>
              🪙 {(p.coins + p.bonus).toLocaleString()}
            </Text>
            <Text style={styles.muted}>
              {p.coins.toLocaleString()} coins{p.bonus > 0 ? ` + ${p.bonus} bonus` : ''} · {p.priceLabel}
            </Text>
          </View>
          <Button
            title={busy === `pkg-${p.id}` ? 'Adding…' : 'Top up'}
            onPress={() => recharge(p.id)}
            disabled={busy === `pkg-${p.id}`}
          />
        </View>
      ))}

      <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17, marginTop: 14, marginBottom: 4 }}>
        🏪 Official offline coin merchants
      </Text>
      <Text style={[styles.muted, { marginBottom: 10 }]}>Coins are sold only by these offline merchants — no online merchant.</Text>
      {merchants.length === 0 ? (
        <View style={styles.card}><Text style={styles.muted}>No offline merchants listed yet.</Text></View>
      ) : (
        merchants.map((m) => (
          <View key={m.id} style={[styles.card, { marginBottom: 10 }]}>
            <Text style={{ color: colors.text, fontWeight: '700' }}>🏪 {m.name}{m.region ? ` · ${m.region}` : ''}</Text>
            <Text style={[styles.muted, { marginTop: 4 }]}>📞 {m.contact || 'Contact in person'}</Text>
            {!!m.note && <Text style={[styles.muted, { marginTop: 4 }]}>{m.note}</Text>}
          </View>
        ))
      )}

      <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17, marginTop: 14, marginBottom: 4 }}>
        🎟️ Invitation code
      </Text>
      <View style={[styles.card, { marginBottom: 14 }]}>
        <Text style={{ color: '#ffdf8a', fontSize: 26, fontWeight: '800', letterSpacing: 5, textAlign: 'center' }}>{invite.code || '—'}</Text>
        <Text style={[styles.muted, { marginTop: 8, textAlign: 'center' }]}>
          Invited: {invite.invitedCount} · Earned: 🪙 {invite.totalEarned.toLocaleString()}
        </Text>
      </View>

      <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17, marginTop: 14, marginBottom: 10 }}>
        Coin history
      </Text>
      <View style={styles.card}>
        {transactions.length === 0 ? (
          <Text style={styles.muted}>No transactions yet.</Text>
        ) : (
          transactions.map((t) => (
            <View key={t.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 }}>
              <Text style={{ color: colors.text, flex: 1, fontSize: 13 }} numberOfLines={1}>
                {t.note || t.type}
              </Text>
              <Text style={{ color: t.amount >= 0 ? colors.success : colors.danger, fontWeight: '700', fontSize: 13 }}>
                {t.amount >= 0 ? '+' : ''}
                {t.amount}
              </Text>
            </View>
          ))
        )}
      </View>

      <Button title="Back" variant="ghost" onPress={() => navigation.goBack()} style={{ marginTop: 14 }} />
    </ScrollView>
  );
}
