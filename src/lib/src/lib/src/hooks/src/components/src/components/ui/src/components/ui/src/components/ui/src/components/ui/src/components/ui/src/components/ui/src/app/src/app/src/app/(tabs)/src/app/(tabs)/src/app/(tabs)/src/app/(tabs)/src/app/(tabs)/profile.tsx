import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { daysLeft, formatCoins, VIP_LABEL } from '@/lib/format';
import { DEFAULT_ME } from '@/lib/seed';
import type { User } from '@/lib/types';

const EMOJIS = ['🐱', '🌸', '🎧', '💎', '🔥', '🌙', '⭐', '🦋'];

export default function ProfileScreen() {
  const colors = useColors();
  const [me, setMe, status] = usePersistentState<User>('me', DEFAULT_ME);
  const [name, setName] = useState(me.name);
  const [saved, setSaved] = useState(false);

  if (status === 'loading') {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </Screen>
    );
  }

  function save() {
    const clean = name.trim();
    if (clean.length < 2) return;
    setMe((prev) => ({ ...prev, name: clean }));
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  return (
    <Screen>
      <Card style={{ alignItems: 'center', gap: spacing.sm }}>
        <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
          <Text style={styles.avatarEmoji}>{me.emoji}</Text>
        </View>
        <Text style={[styles.name, { color: colors.text }]}>{me.name}</Text>
        <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name="diamond" size={13} color={colors.gold} />
          <Text style={[styles.badgeText, { color: colors.gold }]}>
            {VIP_LABEL[me.vipTier]}
            {me.vipTier !== 'none' ? ` · ${daysLeft(me.vipUntil)} din` : ''}
          </Text>
        </View>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{formatCoins(me.coins)}</Text>
            <Text style={[styles.statLabel, { color: colors.muted }]}>Coins</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: colors.text }]}>{VIP_LABEL[me.vipTier]}</Text>
            <Text style={[styles.statLabel, { color: colors.muted }]}>Tier</Text>
          </View>
        </View>
      </Card>

      <Card>
        <TextField
          label="Naam"
          value={name}
          onChangeText={setName}
          placeholder="Apna naam likhein"
          maxLength={24}
        />
        <Text style={[styles.pickLabel, { color: colors.text }]}>Avatar</Text>
        <View style={styles.emojis}>
          {EMOJIS.map((emoji) => (
            <Text
              key={emoji}
              onPress={() => setMe((prev) => ({ ...prev, emoji }))}
              style={[
                styles.emoji,
                {
                  backgroundColor: me.emoji === emoji ? colors.primarySoft : 'transparent',
                  borderColor: me.emoji === emoji ? colors.primary : colors.border,
                },
              ]}>
              {emoji}
            </Text>
          ))}
        </View>
        <Button title={saved ? 'Save ho gaya ✓' : 'Save karein'} onPress={save} />
      </Card>

      <Card onPress={() => router.push('/admin')}>
        <View style={styles.adminRow}>
          <Ionicons name="shield-checkmark-outline" size={22} color={colors.primary} />
          <View style={styles.adminText}>
            <Text style={[styles.adminTitle, { color: colors.text }]}>Admin Panel</Text>
            <Text style={[styles.adminSub, { color: colors.muted }]}>
              Coins dena, VIP control, rooms manage karna
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.xl },
  avatar: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
  avatarEmoji: { fontSize: 40 },
  name: { fontSize: 20, fontWeight: '800' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badgeText: { fontSize: 12, fontWeight: '700' },
  stats: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm, gap: spacing.lg },
  stat: { alignItems: 'center', gap: 2 },
  statValue: { fontSize: 18, fontWeight: '800' },
  statLabel: { fontSize: 11 },
  divider: { width: 1, height: 28 },
  pickLabel: { fontSize: 14, fontWeight: '600' },
  emojis: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  emoji: {
    fontSize: 22,
    padding: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    overflow: 'hidden',
  },
  adminRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  adminText: { flex: 1, gap: 2 },
  adminTitle: { fontSize: 16, fontWeight: '700' },
  adminSub: { fontSize: 12 },
});
