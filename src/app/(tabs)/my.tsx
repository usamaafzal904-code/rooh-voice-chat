import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Card } from '@/components/ui';
import { RoleBadge, VerifiedTick } from '@/components/verified-tick';
import { radius, spacing, useColors } from '@/constants/theme';
import { formatCoins } from '@/lib/catalog';
import { roleOf } from '@/lib/roles';
import { isVipActive, useStore } from '@/lib/store';

const MENU = [
  { icon: 'wallet-outline', label: 'Wallet', route: '/wallet' },
  { icon: 'diamond-outline', label: 'VIP Noble', route: '/vip' },
  { icon: 'storefront-outline', label: 'Rooh Store & Frames', route: '/store' },
  { icon: 'heart-outline', label: 'CP Partnership', route: '/cp' },
  { icon: 'people-circle-outline', label: 'Create Family', route: '/family' },
  { icon: 'people-outline', label: 'Invite & Earn', route: '/invite' },
  { icon: 'storefront-outline', label: 'Rooh Coins Agent', route: '/agents' },
  { icon: 'create-outline', label: 'Edit Profile', route: '/profile' },
  { icon: 'settings-outline', label: 'Settings', route: '/settings' },
] as const;

export default function MyScreen() {
  const colors = useColors();
  const router = useRouter();
  const { profile, wallet } = useStore();
  const vip = isVipActive(profile);
  const role = roleOf(profile);

  return (
    <Screen>
      <Card>
        <View style={styles.head}>
          <View style={[styles.avatar, { backgroundColor: colors.cardAlt }]}>
            <Text style={{ fontSize: 34 }}>🐱</Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={styles.nameRow}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{profile.name}</Text>
              {role.verified ? <VerifiedTick size={16} /> : null}
              {vip ? (
                <View style={[styles.vipBadge, { backgroundColor: colors.gold }]}>
                  <Text style={{ color: colors.onPrimary, fontWeight: '800', fontSize: 11 }}>VIP {profile.vipLevel}</Text>
                </View>
              ) : null}
            </View>
            {role.label ? <RoleBadge label={role.label} size={13} /> : null}
            <Text style={{ color: colors.muted, fontSize: 12 }}>ID: {profile.id.slice(-8).toUpperCase()}</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>Wealth Lv.{profile.wealthLevel}</Text>
          </View>
        </View>
        <Text style={{ color: colors.muted }}>{profile.bio}</Text>
      </Card>

      <View style={styles.stats}>
        <Stat label="Coins" value={formatCoins(wallet.coins)} />
        <Stat label="Diamonds" value={formatCoins(wallet.diamonds)} />
        <Stat label="Charm" value={formatCoins(wallet.charm)} />
      </View>

      <Card>
        {MENU.map((m, i) => (
          <Pressable
            key={m.label}
            onPress={() => router.push(m.route)}
            style={[styles.menuRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
            <Ionicons name={m.icon} size={22} color={colors.primary} />
            <Text style={[styles.menuLabel, { color: colors.text }]}>{m.label}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        ))}
      </Card>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  return (
    <View style={[styles.stat, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.statValue, { color: colors.gold }]}>{value}</Text>
      <Text style={{ color: colors.muted, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { fontSize: 19, fontWeight: '800', flexShrink: 1 },
  vipBadge: { borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  stats: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, borderRadius: radius.md, borderWidth: 1, padding: spacing.sm, alignItems: 'center', gap: 2 },
  statValue: { fontWeight: '800', fontSize: 15 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 14 },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: '600' },
});
