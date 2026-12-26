import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, type CallLog } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Avatar, Button, Field, styles } from '../components/ui';
import { colors } from '../theme';

const COLORS = ['#7c5cff', '#ff5c8a', '#22c55e', '#f59e0b', '#06b6d4', '#ec4899', '#8b5cf6', '#14b8a6'];

type Props = NativeStackScreenProps<any, 'Profile'>;

export function ProfileScreen({ navigation }: Props) {
  const { user, updateUser, logout } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || COLORS[0]);
  const [saving, setSaving] = useState(false);
  const [calls, setCalls] = useState<CallLog[]>([]);

  useEffect(() => {
    api<{ calls: CallLog[] }>('/calls/history')
      .then((res) => setCalls(res.calls))
      .catch(() => {});
  }, []);

  if (!user) return null;

  async function onSave() {
    setSaving(true);
    try {
      const res = await api<{ user: typeof user }>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ displayName, bio, avatarColor }),
      });
      updateUser(res.user as any);
      Alert.alert('Saved', 'Profile updated.');
    } catch (e) {
      Alert.alert('Error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 50 }}>
      <Text style={styles.eyebrow}>Your profile</Text>
      <Text style={[styles.title, { marginTop: 6 }]}>@{user.username}</Text>
      <Text style={[styles.subtitle, { marginBottom: 20 }]}>
        This profile is saved on the server and follows you to every device.
      </Text>

      <View style={[styles.card, { marginBottom: 16 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <Avatar name={displayName || user.displayName} color={avatarColor} size={72} />
          <View>
            <Text style={{ color: colors.text, fontSize: 19, fontWeight: '700' }}>{displayName || user.displayName}</Text>
            <Text style={styles.muted}>@{user.username}</Text>
          </View>
        </View>

        <Field label="Display name" value={displayName} onChangeText={setDisplayName} maxLength={40} />
        <Field label="Bio" value={bio} onChangeText={setBio} maxLength={160} placeholder="A line about you" />

        <Text style={styles.label}>Avatar colour</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
          {COLORS.map((c) => (
            <Pressable
              key={c}
              onPress={() => setAvatarColor(c)}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: c,
                borderWidth: avatarColor === c ? 3 : 0,
                borderColor: '#fff',
              }}
            />
          ))}
        </View>

        <Button title={saving ? 'Saving…' : 'Save changes'} onPress={onSave} disabled={saving} />
      </View>

      <View style={[styles.card, { marginBottom: 16 }]}>
        <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16, marginBottom: 12 }}>Recent calls</Text>
        {calls.length === 0 ? (
          <Text style={styles.muted}>No calls yet. Join a room and tap Call on someone.</Text>
        ) : (
          calls.map((c) => (
            <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
              <Avatar name={c.peer.displayName} color={c.peer.avatarColor} size={32} />
              <Text style={{ color: colors.text, flex: 1, fontWeight: '600' }}>{c.peer.displayName}</Text>
              <Text style={styles.muted}>
                {c.direction === 'outgoing' ? '↗' : '↙'} {c.status}
                {c.durationSeconds > 0 ? ` · ${c.durationSeconds}s` : ''}
              </Text>
            </View>
          ))
        )}
      </View>

      <Button title="Back to rooms" variant="ghost" onPress={() => navigation.goBack()} />
      <Button title="Log out" variant="danger" onPress={logout} style={{ marginTop: 8 }} />
    </ScrollView>
  );
}
