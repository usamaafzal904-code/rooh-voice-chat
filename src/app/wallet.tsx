import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { COIN_PACKAGES, formatNumber, packageCoins } from '@/lib/catalog';
import { useStore } from '@/lib/store';

export default function WalletScreen() {
  const colors = useColors();
  const router = useRouter();
  const { wallet, addCoins, setWallet } = useStore();
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState<string | null>(null);

  function redeem() {
    setErr(null);
    setMsg('');
    const c = code.trim().toUpperCase();
    if (c.length < 4) {
      setErr('Enter the code you got from your Rooh Coins Agent.');
      return;
    }
    if (wallet.usedCodes.includes(c)) {
      setErr('This code was already used on this phone.');
      return;
    }
    // Offline codes: ROOH-<coins>-<random>. The agent gives the code after payment.
    const m = /^ROOH-(\d+)-[A-Z0-9]{4,}$/.exec(c);
    if (!m) {
      setErr('Invalid code format. Example: ROOH-3000000-AB12');
      return;
    }
    const amount = Number(m[1]);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 3_000_000_000) {
      setErr('This code is not valid.');
      return;
    }
    setWallet((w) => ({ ...w, usedCodes: [...w.usedCodes, c] }));
    addCoins(amount, 'coin_in', `Agent code ${c}`);
    setMsg(`Added ${formatNumber(amount)} coins to your wallet.`);
    setCode('');
  }

  return (
    <Screen>
      <Card>
        <Text style={{ color: colors.muted, fontSize: 12 }}>COIN BALANCE</Text>
        <Text style={[styles.balance, { color: colors.gold }]}>{formatNumber(wallet.coins)}</Text>
        <Text style={{ color: colors.muted, fontSize: 12 }}>1 USD = 3,000,000 coins</Text>
      </Card>

      <Card>
        <Text style={[styles.section, { color: colors.text }]}>Redeem agent code</Text>
        <Text style={{ color: colors.muted, fontSize: 13 }}>
          Pay a Rooh Coins Agent, get a code, and enter it here. There is no online payment in the app.
        </Text>
        <TextField
          label="Code"
          placeholder="ROOH-3000000-AB12"
          value={code}
          onChangeText={setCode}
          autoCapitalize="characters"
          autoCorrect={false}
          error={err}
        />
        <Button title="Add Coins" icon="add-circle-outline" onPress={redeem} />
        {msg ? <Text style={{ color: colors.success, fontWeight: '600' }}>{msg}</Text> : null}
      </Card>

      <Card>
        <Text style={[styles.section, { color: colors.text }]}>Coin packages</Text>
        {COIN_PACKAGES.map((p) => (
          <View key={p.id} style={[styles.pkgRow, { borderTopColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>${p.usd}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {formatNumber(packageCoins(p.usd, p.bonusPct))} coins{p.bonusPct ? ` (+${p.bonusPct}% bonus)` : ''}
              </Text>
            </View>
            <Pressable onPress={() => router.push('/agents')} style={[styles.agentBtn, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
              <Text style={{ color: colors.gold, fontWeight: '700', fontSize: 12 }}>Buy from agent</Text>
            </Pressable>
          </View>
        ))}
      </Card>

      <Card>
        <Text style={[styles.section, { color: colors.text }]}>Recent activity</Text>
        {wallet.tx.length === 0 ? (
          <Text style={{ color: colors.muted }}>No transactions yet.</Text>
        ) : (
          wallet.tx.slice(0, 20).map((t) => (
            <View key={t.id} style={[styles.txRow, { borderTopColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 13 }} numberOfLines={1}>{t.title}</Text>
                <Text style={{ color: colors.muted, fontSize: 11 }}>{new Date(t.at).toLocaleString()}</Text>
              </View>
              <Text style={{ color: t.amount >= 0 ? colors.success : colors.danger, fontWeight: '700' }}>
                {t.amount >= 0 ? '+' : ''}{formatNumber(t.amount)}
              </Text>
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  balance: { fontSize: 34, fontWeight: '800' },
  section: { fontSize: 16, fontWeight: '800' },
  pkgRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
  agentBtn: { borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth },
});
