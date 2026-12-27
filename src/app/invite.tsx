import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/store';

type InviteData = {
  code: string;
  link: string;
  invited: { id: string; name: string; at: number }[];
  bonusPerInvite: number;
};

export default function InviteScreen() {
  const colors = useColors();
  const { user } = useAuth();
  const [data, setData] = useState<InviteData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<InviteData>('/api/invite');
      setData(res);
      setError(null);
    } catch (e: any) {
      setError(e?.message || 'Invite load nahi hua');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function copy(text: string, which: 'code' | 'link') {
    await Clipboard.setStringAsync(text);
    setCopied(which);
    setTimeout(() => setCopied(null), 1500);
  }

  async function share() {
    if (!data) return;
    await Share.share({
      message: `Rooh Voice Chat par aa jao! Mera invite code: ${data.code}\n${data.link}`,
    });
  }

  if (!data) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        {error ? <Text style={{ color: colors.danger }}>{error}</Text> : <ActivityIndicator color={colors.primary} />}
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Card>
        <Text style={[styles.section, { color: colors.text }]}>Aapka invite code</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Copy invite code"
          onPress={() => copy(data.code, 'code')}
          style={[styles.codeBox, { backgroundColor: colors.cardAlt, borderColor: colors.primary }]}>
          <Text style={[styles.code, { color: colors.primary }]}>{data.code}</Text>
          <Ionicons name={copied === 'code' ? 'checkmark' : 'copy'} size={18} color={colors.primary} />
        </Pressable>
        <Text style={[styles.hint, { color: colors.muted }]}>
          Dost sign-up karte waqt yeh code likhein — aapko har invite par {data.bonusPerInvite} Rooh
          Coins milte hain, aur naye user ko 500 coins welcome bonus.
        </Text>
      </Card>

      <Card>
        <Text style={[styles.section, { color: colors.text }]}>Invite link</Text>
        <Text style={[styles.link, { color: colors.text }]} selectable>
          {data.link}
        </Text>
        <Button
          title={copied === 'link' ? 'Copied!' : 'Copy link'}
          icon="link"
          variant="secondary"
          onPress={() => copy(data.link, 'link')}
        />
        <Button title="Share invite" icon="share-social" onPress={share} />
      </Card>

      <Card>
        <Text style={[styles.section, { color: colors.text }]}>
          Aapke invite se joined ({data.invited.length})
        </Text>
        {data.invited.length === 0 ? (
          <Text style={[styles.hint, { color: colors.muted }]}>
            Abhi kisi ne aapke code se sign-up nahi kiya.
          </Text>
        ) : (
          data.invited.map((u) => (
            <View key={u.id} style={[styles.row, { borderColor: colors.border }]}>
              <View style={[styles.avatar, { backgroundColor: colors.cardAlt }]}>
                <Text style={{ color: colors.primary, fontWeight: '800' }}>
                  {u.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <Text style={[styles.name, { color: colors.text }]}>{u.name}</Text>
              <Text style={[styles.time, { color: colors.muted }]}>{timeAgo(u.at)}</Text>
            </View>
          ))
        )}
      </Card>

      <Text style={[styles.footer, { color: colors.muted }]}>
        Aapka account: {user?.email}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  section: { fontSize: 15, fontWeight: '700' },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  code: { fontSize: 26, fontWeight: '800', letterSpacing: 4 },
  hint: { fontSize: 12, lineHeight: 18 },
  link: { fontSize: 13, lineHeight: 19 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
  },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  name: { flex: 1, fontSize: 13, fontWeight: '600' },
  time: { fontSize: 11 },
  footer: { fontSize: 11, textAlign: 'center' },
});
