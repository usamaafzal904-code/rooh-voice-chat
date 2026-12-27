import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../lib/auth';
import { Button, Field, styles } from '../components/ui';
import { colors } from '../theme';

type Props = NativeStackScreenProps<any, 'Signup'>;

export function SignupScreen({ navigation }: Props) {
  const { signup } = useAuth();
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    setError('');
    setBusy(true);
    try {
      await signup({ username: username.trim(), email: email.trim(), password, displayName: displayName.trim(), inviteCode: inviteCode.trim() });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 60 }}>
        <Text style={styles.eyebrow}>Rooh Voice Chat</Text>
        <Text style={[styles.title, { fontSize: 32, marginTop: 10 }]}>Create your account</Text>
        <Text style={[styles.subtitle, { marginBottom: 24 }]}>It takes less than a minute.</Text>

        {!!error && <Text style={styles.error}>{error}</Text>}

        <Field label="Username" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} placeholder="ali_raza" />
        <Field label="Display name" value={displayName} onChangeText={setDisplayName} placeholder="Ali Raza" />
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="ali@example.com" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="At least 6 characters" />
        <Field label="Invitation code (optional)" value={inviteCode} onChangeText={(t) => setInviteCode(t.toUpperCase())} autoCapitalize="characters" placeholder="e.g. Q3A5ZM" />

        <Button title={busy ? 'Creating…' : 'Create account'} onPress={onSubmit} disabled={busy} />
        <View style={{ marginTop: 18, alignItems: 'center' }}>
          <Text style={{ color: colors.text2, fontSize: 13 }}>
            Already have an account?{' '}
            <Text style={{ color: '#c4b5fd', fontWeight: '700' }} onPress={() => navigation.navigate('Login')}>
              Sign in
            </Text>
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
