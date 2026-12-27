import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, TextField } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { closeSocket } from '@/lib/socket';
import { getApiUrl, setApiUrl } from '@/lib/server';

export default function LoginScreen() {
  const colors = useColors();
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [server, setServer] = useState(getApiUrl());
  const [showServer, setShowServer] = useState(false);

  async function submit() {
    if (!email.trim() || !password) {
      setError('Email aur password likhein.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const next = await setApiUrl(server);
      if (next !== getApiUrl()) closeSocket();
      await signIn(email.trim(), password);
      router.replace('/(tabs)');
    } catch (e: any) {
      setError(e?.message || 'Login nahi ho saka');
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
              <Ionicons name="mic" size={34} color={colors.primary} />
            </View>
            <Text style={[styles.brand, { color: colors.primary }]}>Rooh Voice Chat</Text>
            <Text style={[styles.tagline, { color: colors.muted }]}>
              Voice rooms, live chat aur Rooh Coins
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text }]}>Login</Text>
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
              placeholder="••••••"
              secureTextEntry
              error={error}
            />
            <Button title={busy ? 'Logging in…' : 'Login'} icon="log-in" onPress={submit} disabled={busy} />
            <Text
              style={[styles.link, { color: colors.muted }]}
              onPress={() => setShowServer((v) => !v)}>
              {showServer ? 'Server address chhupayein' : 'Server address badlein'}
            </Text>
            {showServer ? (
              <TextField
                label="Server address"
                value={server}
                onChangeText={setServer}
                placeholder="https://rooh-backend.onrender.com"
                autoCapitalize="none"
                keyboardType="url"
              />
            ) : null}
            <Link href="/auth/register" asChild>
              <Text style={[styles.link, { color: colors.primary }]}>
                Naya account? Sign up karein
              </Text>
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
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { fontSize: 24, fontWeight: '800' },
  tagline: { fontSize: 13 },
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: spacing.md, gap: spacing.sm },
  title: { fontSize: 18, fontWeight: '800', marginBottom: spacing.xs },
  link: { textAlign: 'center', fontSize: 13, fontWeight: '700', paddingVertical: spacing.sm },
});
