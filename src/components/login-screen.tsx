import { useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';

import { Screen } from '@/components/screen';
import { Button, Card, TextField } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { firebaseAuth, authFromFirebaseUser } from '@/lib/firebase';
import type { Auth } from '@/lib/types';

type Props = { onLogin: (auth: Auth) => void };

/** Direct email + password sign-in; account creation is available on this screen. */
export function LoginScreen({ onLogin }: Props) {
  const colors = useColors();
  const [register, setRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Apna valid Gmail/email address likhein.');
      return;
    }
    if (password.length < 6) {
      setError('Password kam az kam 6 characters ka hona chahiye.');
      return;
    }
    if (register && name.trim().length < 2) {
      setError('Apna display name likhein.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const credential = register
        ? await createUserWithEmailAndPassword(firebaseAuth, cleanEmail, password)
        : await signInWithEmailAndPassword(firebaseAuth, cleanEmail, password);
      if (register) await updateProfile(credential.user, { displayName: name.trim() });
      onLogin(authFromFirebaseUser(credential.user, register ? name.trim() : undefined));
    } catch (e: any) {
      const code = e?.code as string | undefined;
      const messages: Record<string, string> = {
        'auth/invalid-credential': 'Email ya password ghalat hai.',
        'auth/user-not-found': 'Is email ka account nahi mila. Sign up karein.',
        'auth/wrong-password': 'Password ghalat hai.',
        'auth/email-already-in-use': 'Is email par account pehle se bana hua hai.',
        'auth/weak-password': 'Password zyada mazboot rakhein (kam az kam 6 characters).',
        'auth/operation-not-allowed': 'Firebase Console mein Email/Password sign-in enable karna baqi hai.',
        'auth/network-request-failed': 'Internet connection check karein aur dobara koshish karein.',
      };
      setError(messages[code || ''] || e?.message || 'Login nahi ho saka. Dobara koshish karein.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={styles.hero}>
        <Image source={require('../../assets/images/icon.png')} style={styles.logo} contentFit="cover" />
        <Text style={[styles.brand, { color: colors.text }]}>ROOH Voice Chat</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>Apne account se sign in karein</Text>
      </View>
      <Card style={styles.form}>
        {register ? (
          <TextField label="Display name" placeholder="Apna naam" value={name} onChangeText={setName} maxLength={24} />
        ) : null}
        <TextField
          label="Gmail / Email"
          placeholder="you@gmail.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TextField
          label="Password"
          placeholder="Apna password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          onSubmitEditing={submit}
        />
        {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
        <Button title={register ? 'Create account' : 'Login'} icon="log-in-outline" onPress={submit} loading={busy} />
        <Text style={[styles.switchText, { color: colors.muted }]} onPress={() => { setRegister((v) => !v); setError(null); }}>
          {register ? 'Already have an account? Login' : 'New user? Create an account'}
        </Text>
      </Card>
      <Text style={[styles.note, { color: colors.muted }]}>
        Login ke baad aap seedha Party screen par jayenge. Apna room banana optional hai.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.xl, marginBottom: spacing.lg },
  logo: { width: 92, height: 92, borderRadius: 26 },
  brand: { fontSize: 28, fontWeight: '900', letterSpacing: 0.3 },
  subtitle: { fontSize: 13 },
  form: { gap: spacing.md },
  error: { fontSize: 13, fontWeight: '600' },
  switchText: { textAlign: 'center', paddingVertical: spacing.xs, fontWeight: '700' },
  note: { fontSize: 12, textAlign: 'center', marginTop: spacing.md, lineHeight: 18 },
});
