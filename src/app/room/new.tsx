import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, TextField } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { ROOM_THEMES } from '@/lib/catalog';
import { useStore } from '@/lib/store';
import type { Room } from '@/lib/types';

export default function NewRoomScreen() {
  const colors = useColors();
  const router = useRouter();
  const { profile, setRooms } = useStore();
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');
  const [country, setCountry] = useState('Pakistan');
  const [theme, setTheme] = useState(ROOM_THEMES[0]);
  const [error, setError] = useState<string | null>(null);

  function create() {
    if (name.trim().length < 3) {
      setError('Room name must be at least 3 characters.');
      return;
    }
    const id = `r_${Date.now().toString(36)}`;
    const room: Room = {
      id,
      name: name.trim(),
      topic: topic.trim() || 'Welcome to my room',
      country,
      hostName: profile.name || 'Me',
      hostId: profile.id,
      listeners: 1,
      mine: true,
      seats: Array.from({ length: 8 }, (_, i) => ({
        index: i,
        userId: i === 0 ? profile.id : null,
        name: i === 0 ? profile.name || 'Me' : '',
        muted: false,
      })),
    };
    setRooms((prev) => [room, ...prev]);
    router.replace(`/room/${id}`);
  }

  return (
    <Screen>
      <TextField label="Room name" placeholder="e.g. Late Night Talks" value={name} onChangeText={setName} error={error} />
      <TextField label="Room topic" placeholder="What is this room about?" value={topic} onChangeText={setTopic} />
      <TextField label="Country" value={country} onChangeText={setCountry} />

      <Text style={[styles.label, { color: colors.text }]}>Room theme</Text>
      <View style={styles.themes}>
        {ROOM_THEMES.map((t) => (
          <Button
            key={t}
            title={t}
            variant={theme === t ? 'primary' : 'secondary'}
            onPress={() => setTheme(t)}
          />
        ))}
      </View>

      <Button title="Create Room" icon="mic-outline" onPress={create} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600' },
  themes: { gap: spacing.sm },
});
