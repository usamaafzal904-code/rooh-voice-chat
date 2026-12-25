import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Card, EmptyState } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { timeAgo } from '@/lib/format';
import type { ChatMsg } from '@/lib/types';

export default function MessageScreen() {
  const colors = useColors();
  const [messages] = usePersistentState<ChatMsg[]>('chat', []);

  return (
    <Screen>
      <Text style={[styles.title, { color: colors.text }]}>Message</Text>
      {messages.length === 0 ? (
        <EmptyState
          icon="chatbubbles-outline"
          title="Koi message nahi"
          message="Room mein chat karein — messages yahan dikhenge."
        />
      ) : (
        [...messages].reverse().map((m) => (
          <Card key={m.id}>
            <View style={styles.row}>
              <Text style={[styles.author, { color: colors.primary }]}>{m.author}</Text>
              <Text style={[styles.time, { color: colors.muted }]}>{timeAgo(m.at)}</Text>
            </View>
            <Text style={[styles.text, { color: colors.text }]}>{m.text}</Text>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '900' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  author: { fontSize: 12, fontWeight: '800' },
  time: { fontSize: 10 },
  text: { fontSize: 14, lineHeight: 20 },
});
