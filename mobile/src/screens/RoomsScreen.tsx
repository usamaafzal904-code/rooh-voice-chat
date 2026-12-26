import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, type Room } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Avatar, Button, Field, styles } from '../components/ui';
import { colors, radius } from '../theme';

type Props = NativeStackScreenProps<any, 'Rooms'>;

export function RoomsScreen({ navigation }: Props) {
  const { user, logout } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [topic, setTopic] = useState('');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api<{ rooms: Room[] }>('/rooms');
      setRooms(res.rooms);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  async function onCreate() {
    if (!name.trim()) return;
    setCreating(true);
    setError('');
    try {
      const res = await api<{ room: Room }>('/rooms', {
        method: 'POST',
        body: JSON.stringify({ name, description, topic }),
      });
      setName('');
      setDescription('');
      setTopic('');
      setShowCreate(false);
      await load();
      navigation.navigate('VoiceRoom', { roomId: res.room.id, roomName: res.room.name });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCreating(false);
    }
  }

  return (
    <View style={styles.screen}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar name={user?.displayName || '?'} color={user?.avatarColor} size={40} />
          <View>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{user?.displayName}</Text>
            <Text style={styles.muted}>@{user?.username}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title="Wallet" variant="ghost" onPress={() => navigation.navigate('Wallet')} />
          <Button title="Profile" variant="ghost" onPress={() => navigation.navigate('Profile')} />
          <Button title="Log out" variant="ghost" onPress={logout} />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        <Pressable
          onPress={() => navigation.navigate('Wallet')}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: 'rgba(251,191,36,0.12)',
            borderWidth: 1,
            borderColor: 'rgba(251,191,36,0.35)',
          }}
        >
          <Text style={{ color: '#fde68a', fontWeight: '700', fontSize: 13 }}>
            🪙 {(user?.coins ?? 0).toLocaleString()}
          </Text>
        </Pressable>
        {!!user && user.vipLevel > 0 && (
          <View
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: `${user.vipColor}55`,
              backgroundColor: 'rgba(255,255,255,0.05)',
            }}
          >
            <Text style={{ color: user.vipColor, fontWeight: '700', fontSize: 13 }}>
              {user.vipBadge} {user.vipName}
            </Text>
          </View>
        )}
      </View>

      <Text style={styles.eyebrow}>Voice rooms</Text>
      <Text style={[styles.title, { marginTop: 6 }]}>Kahan baat karni hai?</Text>
      <Text style={[styles.subtitle, { marginBottom: 18 }]}>Join a live room or start your own.</Text>

      {!!error && <Text style={styles.error}>{error}</Text>}

      <Button
        title={showCreate ? 'Close' : '+ New room'}
        onPress={() => setShowCreate((v) => !v)}
        style={{ marginBottom: 16 }}
      />

      {showCreate && (
        <View style={[styles.card, { marginBottom: 16 }]}>
          <Field label="Room name" value={name} onChangeText={setName} placeholder="Late night chai" />
          <Field label="Topic" value={topic} onChangeText={setTopic} placeholder="Music, tech, life…" />
          <Field label="Description" value={description} onChangeText={setDescription} placeholder="What is this room about?" />
          <Button title={creating ? 'Creating…' : 'Create room'} onPress={onCreate} disabled={creating} />
        </View>
      )}

      <FlatList
        data={rooms}
        keyExtractor={(r) => String(r.id)}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.text2} />}
        contentContainerStyle={{ paddingBottom: 40, gap: 12 }}
        ListEmptyComponent={
          !loading ? (
            <View style={[styles.card, { alignItems: 'center', paddingVertical: 40 }]}>
              <Text style={{ fontSize: 30, marginBottom: 10 }}>🎙️</Text>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17 }}>No rooms yet</Text>
              <Text style={[styles.subtitle, { textAlign: 'center', marginBottom: 16 }]}>
                Be the first to open a voice room and share it with your friends.
              </Text>
              <Button title="Create the first room" onPress={() => setShowCreate(true)} />
            </View>
          ) : (
            <View />
          )
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('VoiceRoom', { roomId: item.id, roomName: item.name })}
            style={({ pressed }) => [
              styles.card,
              { opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 14,
                  backgroundColor: 'rgba(139,92,246,0.25)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 20 }}>{item.isPrivate ? '🔒' : '🎙️'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{item.name}</Text>
                <Text style={{ color: colors.text2, fontSize: 13, marginTop: 3 }} numberOfLines={2}>
                  {item.description || item.topic || 'A voice room on Rooh'}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }}>
              {item.liveCount > 0 ? (
                <Text style={{ color: colors.success, fontSize: 12, fontWeight: '700' }}>● {item.liveCount} live</Text>
              ) : (
                <Text style={styles.muted}>Empty right now</Text>
              )}
              <Text style={styles.muted}>· Up to {item.maxParticipants}</Text>
              <Text style={styles.muted}>· {item.owner.displayName}</Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}
