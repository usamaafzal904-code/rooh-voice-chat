import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import type { Auth } from '@/lib/types';

type Props = {
  onLogin: (auth: Auth) => void;
};

/** The first screen: the app opens straight on login, like the reference app. */
export function LoginScreen({ onLogin }: Props) {
  const colors = useColors();
  const [phone, setPhone] = useState('');
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function login(method: Auth['method'], name: string, phoneNumber: string | null) {
    onLogin({
      loggedIn: true,
      method,
      phone: phoneNumber,
      name,
      at: new Date().toISOString(),
    });
  }

  function loginByPhone() {
    const clean = phone.replace(/[^0-9+]/g, '');
    if (clean.length < 10) {
      setError('Sahi phone number likhein (kam az kam 10 digits).');
      return;
    }
    setError(null);
    login('phone', `User ${clean.slice(-4)}`, clean);
  }

  return (
    <Screen>
      <View style={styles.hero}>
        <Image source={require('../../assets/images/icon.png')} style={styles.logo} contentFit="cover" />
        <Text style={[styles.brand, { color: colors.text }]}>ROOH</Text>
        <Text style={[styles.tagline, { color: colors.muted }]}>
          Voice chat rooms · gifts · games
        </Text>
      </View>

      <View style={styles.buttons}>
        <Button
          title="Google Login"
          icon="logo-google"
          onPress={() => login('google', 'ROOH Demo User', null)}
        />
        <Button
          title="Facebook Login"
          icon="logo-facebook"
          variant="secondary"
          onPress={() => login('facebook', 'ROOH Demo User', null)}
        />
        <Button
          title="Login by phone"
          icon="call-outline"
          variant="secondary"
          onPress={() => setPhoneOpen((v) => !v)}
        />
      </View>

      {phoneOpen ? (
        <View style={[styles.phoneBox, { borderColor: colors.border, backgroundColor: colors.card }]}>
          <TextField
            label="Phone number"
            placeholder="03xx xxxxxxx"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            maxLength={16}
            error={error}
            onSubmitEditing={loginByPhone}
          />
          <Button title="Continue" onPress={loginByPhone} />
        </View>
      ) : null}

      <Pressable onPress={() => login('google', 'ROOH Demo User', null)} style={styles.agree}>
        <Ionicons name="checkmark-circle-outline" size={16} color={colors.muted} />
        <Text style={[styles.agreeText, { color: colors.muted }]}>
          Logging in means you agree to ROOH <Text style={{ color: colors.primary }}>User Agreement</Text>
        </Text>
      </Pressable>

      <Text style={[styles.demoNote, { color: colors.muted }]}>
        Demo build: koi bhi login button dabayein — account is phone par ban jayega.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.xl, marginBottom: spacing.lg },
  logo: { width: 96, height: 96, borderRadius: 28 },
  brand: { fontSize: 34, fontWeight: '900', letterSpacing: 2 },
  tagline: { fontSize: 13 },
  buttons: { gap: spacing.sm },
  phoneBox: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  agree: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md },
  agreeText: { fontSize: 12, flex: 1 },
  demoNote: { fontSize: 11, textAlign: 'center', marginTop: spacing.sm },
});
