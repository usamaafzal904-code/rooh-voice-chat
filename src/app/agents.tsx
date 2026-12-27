import { Linking, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { AGENTS, COIN_PACKAGES, formatNumber, packageCoins } from '@/lib/catalog';

export default function AgentsScreen() {
  const colors = useColors();

  return (
    <Screen>
      <Card>
        <Text style={[styles.title, { color: colors.text }]}>How it works</Text>
        <Text style={{ color: colors.muted, lineHeight: 20 }}>
          1. Pick a Rooh Coins Agent below and message them on WhatsApp.{'\n'}
          2. Send the payment to the agent (the agent tells you the method).{'\n'}
          3. The agent sends you a code like ROOH-3000000-AB12.{'\n'}
          4. Enter the code in Wallet → Redeem agent code to get your coins.
        </Text>
        <Text style={{ color: colors.gold, fontWeight: '700' }}>1 USD = 3,000,000 coins</Text>
      </Card>

      <Card>
        <Text style={[styles.title, { color: colors.text }]}>Coin packages</Text>
        {COIN_PACKAGES.map((p) => (
          <View key={p.id} style={[styles.row, { borderTopColor: colors.border }]}>
            <Text style={{ color: colors.text, fontWeight: '700', width: 60 }}>${p.usd}</Text>
            <Text style={{ color: colors.muted, flex: 1 }}>
              {formatNumber(packageCoins(p.usd, p.bonusPct))} coins
            </Text>
            {p.bonusPct ? <Text style={{ color: colors.success, fontSize: 12 }}>+{p.bonusPct}%</Text> : null}
          </View>
        ))}
      </Card>

      <Text style={[styles.title, { color: colors.text }]}>Rooh Coins Agents</Text>
      {AGENTS.map((a) => (
        <Card key={a.id}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{a.name}</Text>
          <Text style={{ color: colors.muted, fontSize: 13 }}>
            {a.city} · {a.hours} · ⭐ {a.rating}
          </Text>
          <Text style={{ color: colors.muted, fontSize: 13 }}>{a.whatsapp}</Text>
          <Button
            title="Message on WhatsApp"
            icon="logo-whatsapp"
            onPress={() => Linking.openURL(`https://wa.me/${a.whatsapp.replace(/[^0-9]/g, '')}`)}
          />
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 16, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth },
});
