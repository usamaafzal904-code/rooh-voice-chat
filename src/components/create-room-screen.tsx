import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { MIC_COUNTS } from '@/lib/seed';
import type { Room } from '@/lib/types';

type Props = {
  hostName: string;
  onCreated: (room: Room) => void;
};

/** Step 3 of the flow: the user creates their own room (mode + mic count). */
export function CreateRoomScreen({ hostName, onCreated }: Props) {
  const colors = useColors();
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');
  const [mode, setMode] = useState<'friends' | 'event'>('friends');
  const [micCount, setMicCount] = useState(8);
  const [error, setError] = useState<string | null>(null);

  function submit() {
    const clean = name.trim();
    if (clean.length < 2) {
      setError('Room ka naam likhein (kam az kam 2 letters).');
      return;
    }
    setError(null);
    const roomNo = String(10000000 + Math.floor(Math.random() * 89999999));
    onCreated({
      id: `room_${Date.now().toString(36)}`,
      roomNo,
      name: clean,
      topic: topic.trim() || 'Aapka naya room',
      hostName,
      listeners: 1,
      vipOnly: false,
      coinPerMin: 0,
      isLive: true,
      target: 5_000_000,
      targetProgress: 0,
      targetReward: 500_000,
      micCount,
      mode,
      theme: 'default',
      mine: true,
    });
  }

  return (
    <Screen>
      <View style={styles.hero}>
        <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name="mic-outline" size={40} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Apna room banayein</Text>
        <Text style={[styles.sub, { color: colors.muted }]}>
          Room ka naam, mode aur mic seats chunein — phir room live ho jayega.
        </Text>
      </View>

      <Card>
        <TextField
          label="Room name"
          placeholder="Jaise: Late Night Chill"
          value={name}
          onChangeText={setName}
          maxLength={30}
        />
        <TextField
          label="Topic"
          placeholder="Room ka topic"
          value={topic}
          onChangeText={setTopic}
          maxLength={60}
        />
        {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
      </Card>

      <Card>
        <Text style={[styles.label, { color: colors.text }]}>Choose party mode</Text>
        <View style={styles.row}>
          {([
            { id: 'friends', label: 'Making friends', emoji: '🤝' },
            { id: 'event', label: 'Event hosting mode', emoji: '🎉' },
          ] as const).map((m) => (
            <Pressable
              key={m.id}
              onPress={() => setMode(m.id)}
              style={[
                styles.mode,
                {
                  backgroundColor: mode === m.id ? colors.primarySoft : colors.background,
                  borderColor: mode === m.id ? colors.primary : colors.border,
                },
              ]}>
              <Text style={styles.modeEmoji}>{m.emoji}</Text>
              <Text style={[styles.modeText, { color: mode === m.id ? colors.primary : colors.muted }]}>
                {m.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.text }]}>Number of mics</Text>
        <View style={styles.row}>
          {MIC_COUNTS.map((n) => (
            <Pressable
              key={n}
              onPress={() => setMicCount(n)}
              style={[
                styles.micChip,
                {
                  backgroundColor: micCount === n ? colors.primary : colors.background,
                  borderColor: micCount === n ? colors.primary : colors.border,
                },
              ]}>
              <Text style={[styles.micChipText, { color: micCount === n ? '#FFFFFF' : colors.muted }]}>
                {n}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Button title="Room banayein" icon="checkmark-circle-outline" onPress={submit} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg },
  icon: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '900' },
  sub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  label: { fontSize: 14, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  mode: {
    flex: 1,
    minWidth: 130,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    gap: 4,
  },
  modeEmoji: { fontSize: 22 },
  modeText: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  micChip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  micChipText: { fontSize: 13, fontWeight: '800' },
  error: { fontSize: 13, fontWeight: '600' },
});
