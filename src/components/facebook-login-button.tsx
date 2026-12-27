import Ionicons from '@expo/vector-icons/Ionicons';
import * as Facebook from 'expo-auth-session/providers/facebook';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { radius, spacing, useColors } from '@/constants/theme';
import { accountFromFacebookToken, type Account } from '@/lib/auth';
import { FACEBOOK_APP_ID } from '@/lib/config';

/**
 * Facebook login button. Mounted only when a Facebook App ID is configured —
 * the expo-auth-session Facebook hook throws during render without a client ID.
 */
export function FacebookLoginButton({
  onAccount,
  onError,
}: {
  onAccount: (account: Account) => void;
  onError: (message: string) => void;
}) {
  const colors = useColors();
  const [busy, setBusy] = useState(false);

  const [request, response, promptAsync] = Facebook.useAuthRequest({
    clientId: FACEBOOK_APP_ID || undefined,
    scopes: ['public_profile', 'email'],
  });

  useEffect(() => {
    if (!response) return;
    if (response.type === 'success') {
      const token = response.params.access_token ?? response.authentication?.accessToken;
      if (!token) {
        onError('Facebook did not return an access token.');
        return;
      }
      setBusy(true);
      accountFromFacebookToken(token)
        .then((res) => {
          if (!res.ok || !res.account) {
            onError(res.message);
            return;
          }
          onAccount(res.account);
        })
        .finally(() => setBusy(false));
    } else if (response.type === 'error') {
      onError(response.error?.description ?? 'Facebook login was cancelled.');
    }
  }, [response]);

  return (
    <Pressable
      disabled={busy || !request}
      onPress={() => {
        onError('');
        promptAsync();
      }}
      style={({ pressed }) => [styles.btn, { backgroundColor: colors.primary }, pressed && { opacity: 0.8 }]}>
      {busy ? (
        <ActivityIndicator color={colors.onPrimary} />
      ) : (
        <>
          <Ionicons name="logo-facebook" size={20} color={colors.onPrimary} />
          <Text style={[styles.text, { color: colors.onPrimary }]}>Facebook Login</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 52, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: spacing.sm,
  },
  text: { fontSize: 16, fontWeight: '800' },
});
