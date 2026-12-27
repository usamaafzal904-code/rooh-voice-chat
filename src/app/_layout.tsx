import { DarkTheme, ThemeProvider } from 'expo-router';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useColors } from '@/constants/theme';
import { StoreProvider, useStore } from '@/lib/store';

const RoohTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#0B0910',
    card: '#17131F',
    text: '#F6F1E7',
    border: '#2C2438',
    primary: '#F5C451',
  },
};

function AuthGate() {
  const { profile, status } = useStore();
  const segments = useSegments();
  const router = useRouter();
  const colors = useColors();

  useEffect(() => {
    if (status !== 'ready') return;
    const inLogin = segments[0] === 'login';
    if (!profile.id && !inLogin) {
      router.replace('/login');
    } else if (profile.id && inLogin) {
      router.replace('/(tabs)');
    }
  }, [profile.id, status, segments, router]);

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="room/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="wallet" options={{ title: 'Wallet' }} />
      <Stack.Screen name="vip" options={{ title: 'VIP Noble' }} />
      <Stack.Screen name="invite" options={{ title: 'Invite & Earn' }} />
      <Stack.Screen name="agents" options={{ title: 'Rooh Coins Agent' }} />
      <Stack.Screen name="profile" options={{ title: 'Edit Profile' }} />
      <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      <Stack.Screen name="+not-found" options={{ title: 'Not found' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider value={RoohTheme}>
      <StoreProvider>
        <AuthGate />
      </StoreProvider>
      <StatusBar style="light" />
    </ThemeProvider>
  );
}
