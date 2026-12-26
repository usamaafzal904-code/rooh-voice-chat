import { useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { getAuth, signInWithPhoneNumber, type ConfirmationResult } from '@react-native-firebase/auth';

import { Screen } from '@/components/screen';
import { Button, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import type { Auth } from '@/lib/types';

type Props = {
  onLogin: (auth: Auth) => void;
};

function toPakistanE164(value: string): string | null {
  const digits = value.replace(/[^0-9]/g, '');
  let national = digits;
  if (digits.startsWith('0092')) national = digits.slice(4);
  else if (digits.startsWith('92')) national = digits.slice(2);
  else if (digits.startsWith('0')) national = digits.slice(1);
  if (!/^3\d{9}$/.test(national)) return null;
  return `+92${national}`;
}

function friendlyAuthError(error: unknown): string {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
  if (code.includes('invalid-phone-number')) return 'Phone number درست نہیں۔ +92 کے ساتھ اپنا موبائل نمبر لکھیں۔';
  if (code.includes('too-many-requests')) return 'بہت زیادہ کوششیں ہوئیں۔ کچھ دیر بعد دوبارہ کوشش کریں۔';
  if (code.includes('quota-exceeded')) return 'اس وقت SMS limit مکمل ہے۔ بعد میں دوبارہ کوشش کریں۔';
  if (code.includes('network-request-failed')) return 'انٹرنیٹ کنکشن چیک کریں اور دوبارہ کوشش کریں۔';
  if (code.includes('invalid-verification-code')) return 'OTP غلط ہے۔ SMS میں آیا ہوا 6 ہندسوں کا کوڈ لکھیں۔';
  if (code.includes('session-expired')) return 'OTP کی مدت ختم ہو گئی ہے۔ نیا کوڈ منگوائیں۔';
  return 'Firebase OTP مکمل نہیں ہو سکا۔ Firebase setup اور internet connection چیک کریں۔';
}

/** Firebase native phone OTP. Requires an EAS/native development or release build, not Expo Go. */
export function LoginScreen({ onLogin }: Props) {
  const colors = useColors();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function requestOtp() {
    const e164 = toPakistanE164(phone);
    if (!e164) {
      setError('پاکستانی موبائل نمبر لکھیں، مثال: 03XXXXXXXXX یا +923XXXXXXXXX');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await signInWithPhoneNumber(getAuth(), e164);
      setConfirmation(result);
      setNotice(`OTP ${e164} پر بھیج دیا گیا ہے۔`);
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp() {
    if (!confirmation) return;
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('SMS والا 6 ہندسوں کا OTP لکھیں۔');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const credential = await confirmation.confirm(otp.trim());
      const user = credential.user;
      const verifiedPhone = user.phoneNumber ?? toPakistanE164(phone) ?? '';
      onLogin({
        loggedIn: true,
        method: 'phone',
        phone: verifiedPhone,
        name: user.displayName || `User ${verifiedPhone.slice(-4)}`,
        at: new Date().toISOString(),
        email: user.email,
        uid: null,
        firebaseUid: user.uid,
        roomId: null,
      });
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={styles.hero}>
        <Image source={require('../../assets/images/icon.png')} style={styles.logo} contentFit="cover" />
        <Text style={[styles.brand, { color: colors.text }]}>ROOH</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>VOICE CHAT</Text>
      </View>

      <View style={[styles.phoneBox, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <Text style={[styles.heading, { color: colors.text }]}>Login with mobile number</Text>
        <TextField
          label="Pakistan mobile number"
          placeholder="03XXXXXXXXX"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          maxLength={16}
          editable={!confirmation && !busy}
          error={error && !confirmation ? error : undefined}
        />
        {!confirmation ? (
          <Button title={busy ? 'Sending OTP…' : 'Send OTP'} onPress={requestOtp} />
        ) : (
          <>
            <Text style={[styles.notice, { color: colors.primary }]}>{notice}</Text>
            <TextField
              label="6-digit OTP"
              placeholder="Enter SMS code"
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              maxLength={6}
              editable={!busy}
              error={error || undefined}
              onSubmitEditing={verifyOtp}
            />
            <Button title={busy ? 'Verifying…' : 'Verify and continue'} onPress={verifyOtp} />
            <Button
              title="Change number / resend OTP"
              variant="secondary"
              onPress={() => {
                setConfirmation(null);
                setOtp('');
                setError(null);
                setNotice(null);
              }}
            />
          </>
        )}
      </View>

      <Text style={[styles.notice, { color: colors.muted }]}>
        By continuing, you agree that your phone number may be processed by Google Firebase to verify your identity and prevent abuse.
      </Text>
      <Text style={[styles.agreeText, { color: colors.muted }]}>
        By continuing, you agree to the ROOH Voice Chat User Agreement.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 2, marginTop: spacing.xl, marginBottom: spacing.lg },
  logo: { width: 104, height: 104, borderRadius: 30 },
  brand: { fontSize: 36, fontWeight: '900', letterSpacing: 2 },
  subtitle: { fontSize: 12, fontWeight: '800', letterSpacing: 4 },
  heading: { fontSize: 18, fontWeight: '800', marginBottom: spacing.sm },
  phoneBox: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  notice: { fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: spacing.md },
  agreeText: { fontSize: 12, textAlign: 'center', marginTop: spacing.md },
});
