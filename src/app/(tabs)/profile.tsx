import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { formatCoins, timeAgo, useCoins, useLedger, useProfile } from '@/lib/store';

export default function ProfileScreen() {
  const colors = useColors();
  const router = useRouter();
  const [profile, setProfile] = useProfile();
  const [coins] = useCoins();
  const [ledger] = useLedger();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [error, setError] = useState<string | null>(null);

  function save() {
    const clean = name.trim();
    if (clean.length < 2) {
      setError('Naam kam se kam 2 characters ka hona chahiye.');
      return;
    }
    setError(null);
    setProfile((p) => ({ ...p, name: clean, bio: bio.trim() }));
    setEditing(false);
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>My Profile</Text>

        <Card>
          <View style={styles.head}>
            <View style={[styles.avatar, { backgroundColor: colors.cardAlt, borderColor: colors.primary }]}>
              <Text style={[styles.initial, { color: colors.primary }]}>
                {profile.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: colors.text }]}>{profile.name}</Text>
              <Text style={[styles.meta, { color: colors.muted }]}>
                ID: {profile.userId} · Lv.{profile.level} · VIP {profile.vip}
              </Text>
              <Text style={[styles.bio, { color: colors.muted }]}>{profile.bio}</Text>
            </View>
          </View>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.primary }]}>{formatCoins(coins)}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>Rooh Coins</Text>
            </View>
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.text }]}>{profile.level}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>Level</Text>
            </View>
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.text }]}>{profile.vip}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>VIP</Text>
            </View>
          </View>
        </Card>

        {editing ? (
          <Card>
            <TextField label="Display name" value={name} onChangeText={setName} error={error} />
            <TextField label="Bio" value={bio} onChangeText={setBio} />
            <Button title="Save" icon="checkmark" onPress={save} />
            <Button title="Cancel" variant="ghost" onPress={() => setEditing(false)} />
          </Card>
        ) : (
          <Button title="Edit profile" icon="create-outline" variant="secondary" onPress={() => setEditing(true)} />
        )}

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
