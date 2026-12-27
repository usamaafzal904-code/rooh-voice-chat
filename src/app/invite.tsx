import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { INVITE_BASE_URL } from '@/lib/config';
import { useStore } from '@/lib/store';

export default function InviteScreen() {
  const colors = useColors();
  const { profile } = useStore();
  const [msg, setMsg] = useState('');
  const code = profile.id ? profile.id.slice(-6).toUpperCase() : 'ROOH01';
  const link = `${INVITE_BASE_URL}?ref=${code}`;

  async function share() {
    try {
      await Share.share({
        message:
          `Join me on Rooh Voice Chat! 🎙️\n` +
          `Download the app: ${link}\n` +
          `If the link does not open, search "Rooh Voice Chat" on Google Play or open it in Chrome.\n` +
          `My invite code: ${code}`,
      });
    } catch {
      setMsg('Could not open the share sheet on this device.');
    }
  }

  return (
    <Screen>
      <Card>
        <Text style={{ color: colors.muted, fontSize: 12 }}>MY INVITE CODE</Text>
        <Text style={[styles.code, { color: colors.gold }]}>{code}</Text>
        <Text style={{ color: colors.muted, fontSize: 13 }}>
          Share your link. When a friend installs the app with your code, you both get bonus coins.
        </Text>
      </Card>

      <Card>
        <Text style={[styles.label, { color: colors.text }]}>Your invite link</Text>
        <Text style={{ color: colors.primary, fontSize: 13 }} selectable>{link}</Text>
        <Button title="Share invite link" icon="share-social-outline" onPress={share} />
        {msg ? <Text style={{ color: colors.danger }}>{msg}</Text> : null}
      </Card>

      <Card>
        <Text style={[styles.label, { color: colors.text }]}>How your friend installs</Text>
        <Text style={{ color: colors.muted, lineHeight: 20 }}>
          1. They tap your link — it opens in Chrome and takes them to the download page.{'\n'}
          2. On the page they tap "Download APK" or "Open Google Play".{'\n'}
          3. After installing, they open the app and enter your invite code.
        </Text>
      </Card>

      <View style={[styles.note, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
        <Text style={{ color: colors.gold, fontSize: 12 }}>
          The link points to your download page. Set it in .env as EXPO_PUBLIC_INVITE_BASE_URL.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  code: { fontSize: 34, fontWeight: '800', letterSpacing: 4 },
  label: { fontSize: 15, fontWeight: '700' },
  note: { borderRadius: radius.md, borderWidth: 1, padding: spacing.md },
});
