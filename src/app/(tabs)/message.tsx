import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Card, EmptyState } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { useStore } from '@/lib/store';

export default function MessageScreen() {
  const colors = useColors();
  const { giftLog } = useStore();

  if (giftLog.length === 0) {
    return (
      <Screen scroll={false}>
        <EmptyState
          icon="chatbubbles-outline"
          title="No messages yet"
          message="Gifts you send or receive in rooms will show up here."
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Text style={[styles.section, { color: colors.text }]}>Gift activity</Text>
      {giftLog.map((g) => (
        <Card key={g.id}>
          <View style={styles.row}>
            <Text style={{ fontSize: 28 }}>{g.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.text }]}>
                You sent {g.giftName} to {g.toName}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {new Date(g.at).toLocaleString()}
              </Text>
            </View>
            <Text style={{ color: colors.gold, fontWeight: '700' }}>-{g.price.toLocaleString()}</Text>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 17, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { fontWeight: '600' },
});
