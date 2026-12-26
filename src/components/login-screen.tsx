import { useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import type { Auth } from '@/lib/types';

type Props = {
  onLogin: (auth: Auth) => void;
};

/**
 * Temporary local-preview sign-in. Production phone OTP must replace this
 * callback with Firebase Phone Auth before public release.
 */
export function LoginScreen({ onLogin }: Props) {
  const colors = useColors();
  const [phone, setPhone] = useState('');
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function loginByPhonePreview() {
    const clean = phone.replace(/[^0-9+]/g, '');
    if (clean.length < 10) {
      setError('Sahi phone number likhein (kam az kam 10 digits).');
      return;
    }
    setError(null);
    onLogin({
      loggedIn: true,
      method: 'phone',
      phone: clean,
      name: `User ${clean.slice(-4)}`,
      at: new Date().toISOString(),
      email: null,
      uid: null,
      roomId: null,
    });
  }

  return (
    <Screen>
      <View style={styles.hero}>
        <Image source={require('../../assets/images/icon.png')} style={styles.logo} contentFit="cover" />
        <Text style={[styles.brand, { color: colors.text }]}>ROOH</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>VOICE CHAT</Text>
      </View>

      <View style={styles.buttons}>
        <Button
          title="Continue with phone (preview)"
          icon="phone-portrait-outline"
          onPress={() => setPhoneOpen((v) => !v)}
        />
      </View>

      {phoneOpen ? (
        <View style={[styles.phoneBox, { borderColor: colors.border, backgroundColor: colors.card }]}>
          <TextField
            label="Phone number"
            placeholder="+92 3xx xxxxxxx"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            maxLength={16}
            error={error}
            onSubmitEditing={loginByPhonePreview}
          />
          <Button title="Continue to preview" onPress={loginByPhonePreview} />
        </View>
      ) : null}

      <Text style={[styles.notice, { color: colors.muted }]}>
        Preview build only: phone verification is not active yet. Firebase OTP will be enabled before public launch.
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
  buttons: { gap: spacing.sm },
  phoneBox: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  notice: { fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: spacing.md },
  agreeText: { fontSize: 12, textAlign: 'center', marginTop: spacing.md },
});
