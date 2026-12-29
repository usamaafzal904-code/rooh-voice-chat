import Ionicons from '@expo/vector-icons/Ionicons';
import * as Google from 'expo-auth-session/providers/google';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { radius, spacing, useColors } from '@/constants/theme';
import { accountFromGoogleIdToken, type Account } from '@/lib/auth';
import {
  GOOGLE_ANDROID_CLIENT_ID, GOOGLE_IOS_CLIENT_ID, GOOGLE_WEB_CLIENT_ID,
} from '@/lib/config';

/**
 * Google (Gmail) login button.
 *
 * IMPORTANT: this component is only mounted when a Google client ID is configured.
 * expo-auth-session's Google hook throws "Client Id property ... must be defined"
 * during render when the client ID is missing, which crashed the app on launch.
 * Keeping the hook inside this child component means the hook never runs unless
 * the app was built with a client ID.
 */
export function GoogleLoginButton({
  onAccount,
  onError,
}: {
  onAccount: (account: Account) => void;
  onError: (message: string) => void;
}) {
  const colors = useColors();
  const [busy, setBusy] = useState(false);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: GOOGLE_WEB_CLIENT_ID || undefined,
    webClientId: GOOGLE_WEB_CLIENT_ID || undefined,
    androidClientId: GOOGLE_ANDROID_CLIENT_ID || undefined,
    iosClientId: GOOGLE_IOS_CLIENT_ID || undefined,
    selectAccount: true,
  });

  useEffect(() => {
    if (!response) return;
    if (response.type === 'success') {
      const idToken = response.params.id_token;
      if (!idToken) {
        onError('Google did not return an ID token. Check the OAuth client ID in .env.');
        return;
      }
      setBusy(true);
      accountFromGoogleIdToken(idToken)
        .then((res) => {
          if (!res.ok || !res.account) {
            onError(res.message);
            return;
          }
          onAccount(res.account);
        })
        .catch((error) => onError(error instanceof Error ? error.message : String(error)))
        .finally(() => setBusy(false));
    } else if (response.type === 'error') {
      onError(response.error?.description ?? 'Google login was cancelled.');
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
          <Ionicons name="logo-google" size={20} color={colors.onPrimary} />
          <Text style={[styles.text, { color: colors.onPrimary }]}>Google Login</Text>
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
