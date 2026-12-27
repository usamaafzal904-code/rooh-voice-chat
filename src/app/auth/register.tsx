import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, TextField } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { useAuth } from '@/lib/auth';

export default function RegisterScreen() {
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string }>();
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState(params.code ? String(params.code) : '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (name.trim().length < 2) return setError('Naam kam az kam 2 harf ka ho.');
    if (!email.trim()) return setError('Email likhein.');
    if (password.length < 6) return setError('Password kam az kam 6 harf ka ho.');
    setError(null);
    setBusy(true);
    try {
      await signUp(name.trim(), email.trim(), password, inviteCode.trim() || undefined);
      router.replace('/(tabs)');
    } catch (e: any) {
      setError(e?.message || 'Sign up nahi ho saka');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brandWrap}>
            <View style={[styles.logo, { backgroundColor: colors.card, borderColor: colors.primary }]}>
              <Ionicons name="mic" size={30} color={colors.primary} />
            </View>
            <Text style={[styles.brand, { color: colors.primary }]}>Create account</Text>
            <Text style={[styles.tagline, { color: colors.muted }]}>
              Join karein aur 500 Rooh Coins welcome bonus payein
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TextField label="Display name" value={name} onChangeText={setName} placeholder="Aapka naam" />
            <TextField
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <TextField
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="kam az kam 6 harf"
              secureTextEntry
            />
            <TextField
              label="Invite code (optional)"
              value={inviteCode}
              onChangeText={setInviteCode}
              placeholder="e.g. 1A2B3C4D"
              autoCapitalize="characters"
              hint="Kisi ne aapko invite kiya hai to uska code yahan likhein."
              error={error}
            />
            <Button title={busy ? 'Creating…' : 'Sign up'} icon="person-add" onPress={submit} disabled={busy} />
            <Link href="/auth/login" asChild>
              <Text style={[styles.link, { color: colors.primary }]}>Pehle se account hai? Login karein</Text>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.lg },
  brandWrap: { alignItems: 'center', gap: spacing.sm },
  logo: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { fontSize: 22, fontWeight: '800' },
  tagline: { fontSize: 13, textAlign: 'center' },
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: spacing.md, gap: spacing.sm },
  link: { textAlign: 'center', fontSize: 13, fontWeight: '700', paddingVertical: spacing.sm },
});
