import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../lib/auth';
import { Button, Field, styles } from '../components/ui';
import { colors } from '../theme';

type Props = NativeStackScreenProps<any, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    setError('');
    setBusy(true);
    try {
      await login(identifier.trim(), password);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 70 }}>
        <Text style={styles.eyebrow}>Rooh Voice Chat</Text>
        <Text style={[styles.title, { fontSize: 34, marginTop: 10 }]}>Welcome back</Text>
        <Text style={[styles.subtitle, { marginBottom: 28 }]}>Sign in to join your rooms and calls.</Text>

        {!!error && <Text style={styles.error}>{error}</Text>}

        <Field
          label="Username or email"
          value={identifier}
          onChangeText={setIdentifier}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="ali or ali@example.com"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="••••••••"
        />

        <Button title={busy ? 'Signing in…' : 'Sign in'} onPress={onSubmit} disabled={busy} />
        <View style={{ marginTop: 18, alignItems: 'center' }}>
          <Text style={{ color: colors.text2, fontSize: 13 }}>
            New to Rooh?{' '}
            <Text style={{ color: '#c4b5fd', fontWeight: '700' }} onPress={() => navigation.navigate('Signup')}>
              Create an account
            </Text>
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
