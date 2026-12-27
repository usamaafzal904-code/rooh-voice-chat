import Ionicons from '@expo/vector-icons/Ionicons';
import * as Facebook from 'expo-auth-session/providers/facebook';
import * as Google from 'expo-auth-session/providers/google';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import {
  accountFromFacebookToken, accountFromGoogleIdToken, createPhoneAccount, isValidPassword, isValidPhone,
  loginWithPhonePassword, normalizePhone, requestPhoneOtp, verifyPhoneOtp, type Account,
} from '@/lib/auth';
import {
  FACEBOOK_APP_ID, GOOGLE_ANDROID_CLIENT_ID, GOOGLE_IOS_CLIENT_ID, GOOGLE_WEB_CLIENT_ID,
  facebookConfigured, googleConfigured,
} from '@/lib/config';
import { useStore } from '@/lib/store';

type Step = 'landing' | 'phone' | 'otp' | 'password' | 'login-password';

export default function LoginScreen() {
  const colors = useColors();
  const router = useRouter();
  const { setProfile } = useStore();
  const [step, setStep] = useState<Step>('landing');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [localCode, setLocalCode] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  /* ------------------------------ Google (Gmail) ------------------------------ */
  const [googleRequest, googleResponse, promptGoogle] = Google.useIdTokenAuthRequest({
    clientId: GOOGLE_WEB_CLIENT_ID || undefined,
    webClientId: GOOGLE_WEB_CLIENT_ID || undefined,
    androidClientId: GOOGLE_ANDROID_CLIENT_ID || undefined,
    iosClientId: GOOGLE_IOS_CLIENT_ID || undefined,
    selectAccount: true,
  });

  useEffect(() => {
    if (!googleResponse) return;
    if (googleResponse.type === 'success') {
      const idToken = googleResponse.params.id_token;
      if (!idToken) {
        setError('Google did not return an ID token. Check the OAuth client ID in .env.');
        return;
      }
      setBusy(true);
      accountFromGoogleIdToken(idToken)
        .then((res) => {
          if (!res.ok || !res.account) {
            setError(res.message);
            return;
          }
          finish(res.account);
        })
        .finally(() => setBusy(false));
    } else if (googleResponse.type === 'error') {
      setError(googleResponse.error?.description ?? 'Google login was cancelled.');
    }
  }, [googleResponse]);

  /* -------------------------------- Facebook -------------------------------- */
  const [fbRequest, fbResponse, promptFacebook] = Facebook.useAuthRequest({
    clientId: FACEBOOK_APP_ID || undefined,
    scopes: ['public_profile', 'email'],
  });

  useEffect(() => {
    if (!fbResponse) return;
    if (fbResponse.type === 'success') {
      const token = fbResponse.params.access_token ?? fbResponse.authentication?.accessToken;
      if (!token) {
        setError('Facebook did not return an access token.');
        return;
      }
      setBusy(true);
      accountFromFacebookToken(token)
        .then((res) => {
          if (!res.ok || !res.account) {
            setError(res.message);
            return;
          }
          finish(res.account);
        })
        .finally(() => setBusy(false));
    } else if (fbResponse.type === 'error') {
      setError(fbResponse.error?.description ?? 'Facebook login was cancelled.');
    }
  }, [fbResponse]);

  function finish(account: Account) {
    setProfile({
      id: account.id,
      name: account.name,
      email: account.email ?? '',
      phone: account.phone ?? '',
      bio: 'Hey there! I am using Rooh Voice Chat.',
      vipLevel: 0,
      vipUntil: '',
      wealthLevel: 1,
      verified: true,
      createdAt: account.createdAt,
    });
    router.replace('/(tabs)');
  }

  function onGoogle() {
    setError(null);
    if (!googleConfigured) {
      setError('Google login is not configured yet. Add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (and the Android client ID) in .env, then rebuild. See BUILD_GUIDE.md section 3.');
      return;
    }
    if (!googleRequest) {
      setError('Google login is still loading. Try again in a moment.');
      return;
    }
    promptGoogle();
  }

  function onFacebook() {
    setError(null);
    if (!facebookConfigured) {
      setError('Facebook login is not configured yet. Add EXPO_PUBLIC_FACEBOOK_APP_ID in .env, then rebuild. See BUILD_GUIDE.md section 3.');
      return;
    }
    if (!fbRequest) {
      setError('Facebook login is still loading. Try again in a moment.');
      return;
    }
    promptFacebook();
  }

  /* --------------------------------- Phone --------------------------------- */

  async function onSendOtp() {
    setError(null);
    if (!isValidPhone(phone)) {
      setError('Enter a valid phone number with country code, e.g. +923001234567.');
      return;
    }
    setBusy(true);
    const res = await requestPhoneOtp(phone);
    setBusy(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setLocalCode(res.localCode ?? '');
    setInfo(res.message);
    setCode('');
    setStep('otp');
  }

  async function onVerifyOtp() {
    setError(null);
    if (localCode && code.trim() !== localCode) {
      setError('That code does not match. Check the code shown above.');
      return;
    }
    setBusy(true);
    const res = await verifyPhoneOtp(phone, code);
    setBusy(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setPassword('');
    setPassword2('');
    setStep('password');
  }

  async function onCreatePassword() {
    setError(null);
    if (!isValidPassword(password)) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== password2) {
      setError('The two passwords do not match.');
      return;
    }
    setBusy(true);
    const account = await createPhoneAccount(phone, password);
    setBusy(false);
    finish(account);
  }

  async function onPasswordLogin() {
    setError(null);
    setBusy(true);
    const res = await loginWithPhonePassword(phone, password);
    setBusy(false);
    if (!res.ok || !res.account) {
      setError(res.message);
      return;
    }
    finish(res.account);
  }

  function backToLanding() {
    setStep('landing');
    setError(null);
    setInfo('');
    setCode('');
    setPassword('');
    setPassword2('');
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Image source={require('@/assets/images/icon.png')} style={styles.logo} />
            <Text style={[styles.title, { color: colors.gold }]}>Rooh Voice Chat</Text>
            <Text style={[styles.sub, { color: colors.muted }]}>Voice rooms, gifts and friends</Text>
          </View>

          {step === 'landing' ? (
            <View style={styles.form}>
              <Pressable
                onPress={onGoogle}
                style={({ pressed }) => [styles.socialBtn, { backgroundColor: colors.primary }, pressed && { opacity: 0.8 }]}>
                <Ionicons name="logo-google" size={20} color={colors.onPrimary} />
                <Text style={[styles.socialText, { color: colors.onPrimary }]}>Google Login</Text>
              </Pressable>
              <Pressable
                onPress={onFacebook}
                style={({ pressed }) => [styles.socialBtn, { backgroundColor: colors.primary }, pressed && { opacity: 0.8 }]}>
                <Ionicons name="logo-facebook" size={20} color={colors.onPrimary} />
                <Text style={[styles.socialText, { color: colors.onPrimary }]}>Facebook Login</Text>
              </Pressable>
              <Pressable
                onPress={() => { setError(null); setStep('phone'); }}
                style={({ pressed }) => [styles.socialBtn, { backgroundColor: colors.primary }, pressed && { opacity: 0.8 }]}>
                <Ionicons name="phone-portrait-outline" size={20} color={colors.onPrimary} />
                <Text style={[styles.socialText, { color: colors.onPrimary }]}>Phone Login</Text>
              </Pressable>

              {busy ? <ActivityIndicator color={colors.primary} /> : null}
              {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

              <Text style={[styles.legal, { color: colors.muted }]}>
                Agree to the Rooh Voice Chat User Agreement and log in.
              </Text>
            </View>
          ) : null}

          {step === 'phone' ? (
            <View style={styles.form}>
              <Pressable onPress={backToLanding} style={styles.backRow}>
                <Ionicons name="chevron-back" size={18} color={colors.primary} />
                <Text style={{ color: colors.primary }}>Back</Text>
              </Pressable>
              <TextField
                label="Phone number"
                placeholder="+923001234567"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                autoCorrect={false}
                error={error}
                hint="Include the country code. We will send a 6-digit code."
              />
              <Button title="Send code" icon="chatbubble-ellipses-outline" onPress={onSendOtp} loading={busy} />
              <Pressable onPress={() => { setError(null); setStep('login-password'); }} style={styles.linkRow}>
                <Text style={{ color: colors.primary }}>I already have an ID — log in with password</Text>
              </Pressable>
            </View>
          ) : null}

          {step === 'otp' ? (
            <View style={styles.form}>
              <Pressable onPress={() => { setStep('phone'); setError(null); setCode(''); }} style={styles.backRow}>
                <Ionicons name="chevron-back" size={18} color={colors.primary} />
                <Text style={{ color: colors.primary }}>Change number</Text>
              </Pressable>
              <Text style={[styles.sentTo, { color: colors.text }]}>
                Code sent to <Text style={{ color: colors.primary }}>{normalizePhone(phone)}</Text>
              </Text>
              {localCode ? (
                <View style={[styles.codeBox, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
                  <Text style={{ color: colors.muted, fontSize: 13 }}>Your code (local mode)</Text>
                  <Text style={[styles.codeText, { color: colors.gold }]}>{localCode}</Text>
                </View>
              ) : null}
              <TextField
                label="6-digit code"
                placeholder="123456"
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                maxLength={6}
                error={error}
                hint={info}
              />
              <Button title="Verify code" icon="checkmark-circle-outline" onPress={onVerifyOtp} loading={busy} />
            </View>
          ) : null}

          {step === 'password' ? (
            <View style={styles.form}>
              <Text style={[styles.sentTo, { color: colors.text }]}>Number verified ✅</Text>
              <Text style={{ color: colors.muted, fontSize: 13 }}>
                Set a password for {normalizePhone(phone)}. You will use it to log in next time.
              </Text>
              <TextField
                label="New password"
                placeholder="At least 6 characters"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                error={error}
              />
              <TextField
                label="Confirm password"
                placeholder="Type it again"
                value={password2}
                onChangeText={setPassword2}
                secureTextEntry
                autoCapitalize="none"
              />
              <Button title="Create my ID" icon="person-add-outline" onPress={onCreatePassword} loading={busy} />
            </View>
          ) : null}

          {step === 'login-password' ? (
            <View style={styles.form}>
              <Pressable onPress={backToLanding} style={styles.backRow}>
                <Ionicons name="chevron-back" size={18} color={colors.primary} />
                <Text style={{ color: colors.primary }}>Back</Text>
              </Pressable>
              <TextField
                label="Phone number"
                placeholder="+923001234567"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                autoCorrect={false}
              />
              <TextField
                label="Password"
                placeholder="Your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                error={error}
              />
              <Button title="Log in" icon="log-in-outline" onPress={onPasswordLogin} loading={busy} />
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, padding: spacing.lg, justifyContent: 'center', gap: spacing.xl },
  brand: { alignItems: 'center', gap: spacing.sm },
  logo: { width: 104, height: 104, borderRadius: 26 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: 0.3 },
  sub: { fontSize: 15 },
  form: { gap: spacing.md },
  socialBtn: {
    minHeight: 52, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: spacing.sm,
  },
  socialText: { fontSize: 16, fontWeight: '800' },
  legal: { fontSize: 12, textAlign: 'center', lineHeight: 18 },
  error: { fontSize: 13, textAlign: 'center', lineHeight: 18 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  linkRow: { alignItems: 'center', paddingVertical: spacing.sm },
  sentTo: { fontSize: 15 },
  codeBox: { borderRadius: radius.md, borderWidth: 1, padding: spacing.md, alignItems: 'center', gap: 4 },
  codeText: { fontSize: 30, fontWeight: '800', letterSpacing: 6 },
});
