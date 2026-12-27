import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { api, type LedgerEntry } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { closeSocket } from '@/lib/socket';
import { formatCoins, timeAgo } from '@/lib/store';

export default function ProfileScreen() {
  const colors = useColors();
  const router = useRouter();
  const { user, setUser, signOut, refresh } = useAuth();
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ ledger: LedgerEntry[] }>('/api/ledger');
      setLedger(res.ledger);
    } catch {}
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      refresh();
    }, [load, refresh]),
  );

  async function save() {
    const clean = name.trim();
    if (clean.length < 2) {
      setError('Naam kam se kam 2 characters ka hona chahiye.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const res = await api.patch<{ user: any }>('/api/me', { name: clean, bio: bio.trim() });
      setUser(res.user);
      setEditing(false);
    } catch (e: any) {
      setError(e?.message || 'Save nahi hua');
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    closeSocket();
    await signOut();
    router.replace('/auth/login');
  }

  if (!user) return null;

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>My Profile</Text>

        <Card>
          <View style={styles.head}>
            <View style={[styles.avatar, { backgroundColor: colors.cardAlt, borderColor: colors.primary }]}>
              <Text style={[styles.initial, { color: colors.primary }]}>
                {user.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: colors.text }]}>{user.name}</Text>
              <Text style={[styles.meta, { color: colors.muted }]}>
                ID: {user.id.slice(-8).toUpperCase()} · Lv.{user.level} · VIP {user.vip}
              </Text>
              <Text style={[styles.bio, { color: colors.muted }]}>{user.bio}</Text>
            </View>
          </View>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.primary }]}>{formatCoins(user.coins)}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>Rooh Coins</Text>
            </View>
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.text }]}>{user.level}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>Level</Text>
            </View>
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.text }]}>{user.vip}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>VIP</Text>
            </View>
          </View>
        </Card>

        {editing ? (
          <Card>
            <TextField label="Display name" value={name} onChangeText={setName} error={error} />
            <TextField label="Bio" value={bio} onChangeText={setBio} />
            <Button title={saving ? 'Saving…' : 'Save'} icon="checkmark" onPress={save} disabled={saving} />
            <Button title="Cancel" variant="ghost" onPress={() => setEditing(false)} />
          </Card>
        ) : (
          <Button title="Edit profile" icon="create-outline" variant="secondary" onPress={() => setEditing(true)} />
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/invite')}
          style={[styles.link, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="person-add-outline" size={20} color={colors.primary} />
          <Text style={[styles.linkText, { color: colors.text }]}>Invite friends — code {user.inviteCode}</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>

        {user.role === 'agent' || user.role === 'admin' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/agent-orders')}
            style={[styles.link, { backgroundColor: colors.card, borderColor: colors.primary }]}>
            <Ionicons name="receipt-outline" size={20} color={colors.primary} />
            <Text style={[styles.linkText, { color: colors.text }]}>Agent orders — confirm payments</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        ) : null}

        <Card>
          <Text style={[styles.section, { color: colors.text }]}>Coin history</Text>
          {ledger.length === 0 ? (
            <Text style={[styles.empty, { color: colors.muted }]}>
              Abhi koi transaction nahi. Coins agent se lein.
            </Text>
          ) : (
            ledger.slice(0, 20).map((e) => (
              <View key={e.id} style={[styles.entry, { borderColor: colors.border }]}>
                <Ionicons
                  name={e.type === 'in' ? 'arrow-down-circle' : 'arrow-up-circle'}
                  size={20}
                  color={e.type === 'in' ? colors.success : colors.danger}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.entryNote, { color: colors.text }]}>{e.note}</Text>
                  <Text style={[styles.entryTime, { color: colors.muted }]}>{timeAgo(e.at)}</Text>
                </View>
                <Text
                  style={[
                    styles.entryAmount,
                    { color: e.type === 'in' ? colors.success : colors.danger },
                  ]}>
                  {e.type === 'in' ? '+' : '-'}
                  {formatCoins(e.amount)}
                </Text>
              </View>
            ))
          )}
        </Card>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/(tabs)/coins')}
          style={[styles.link, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="cash-outline" size={20} color={colors.primary} />
          <Text style={[styles.linkText, { color: colors.text }]}>Buy Rooh Coins from an agent</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>

        <Button title="Log out" icon="log-out-outline" variant="secondary" onPress={logout} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  title: { fontSize: 22, fontWeight: '800' },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { fontSize: 26, fontWeight: '800' },
  name: { fontSize: 18, fontWeight: '800' },
  meta: { fontSize: 12, marginTop: 2 },
  bio: { fontSize: 12, marginTop: 4 },
  stats: { flexDirection: 'row', justifyContent: 'space-around', marginTop: spacing.sm },
  stat: { alignItems: 'center', gap: 2 },
  statValue: { fontSize: 18, fontWeight: '800' },
  statLabel: { fontSize: 11 },
  section: { fontSize: 15, fontWeight: '700' },
  empty: { fontSize: 12 },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
  },
  entryNote: { fontSize: 12, fontWeight: '600' },
  entryTime: { fontSize: 10, marginTop: 2 },
  entryAmount: { fontSize: 13, fontWeight: '800' },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
  },
  linkText: { flex: 1, fontSize: 14, fontWeight: '600' },
});
