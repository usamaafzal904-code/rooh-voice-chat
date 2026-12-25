import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, useColorScheme, View } from 'react-native';

import { LoginScreen } from '@/components/login-screen';
import { useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { applyDailyLogin, normalizeVip, type DailyState } from '@/lib/demo';
import { DEFAULT_AUTH, DEFAULT_ME } from '@/lib/seed';
import type { Auth, User } from '@/lib/types';

export default function RootLayout() {
  const scheme = useColorScheme();
  const colors = useColors();
  const [auth, setAuth, authStatus] = usePersistentState<Auth>('auth', DEFAULT_AUTH);
  const [me, setMe, meStatus] = usePersistentState<User>('me', DEFAULT_ME);
  const [daily, setDaily, dailyStatus] = usePersistentState<DailyState>('demo-daily-reward', {
    lastClaimDate: null,
    streak: 0,
  });
  const claimed = useRef(false);

  const loading = authStatus === 'loading' || meStatus === 'loading' || dailyStatus === 'loading';

  // Daily login reward: granted automatically the first time the app is opened on a
  // new day, right after login — no button press needed.
  useEffect(() => {
    if (loading || !auth.loggedIn || claimed.current) return;
    claimed.current = true;
    const now = new Date();
    const result = applyDailyLogin(normalizeVip(me, now), daily, now);
    if (result.granted) {
      setMe(result.user);
      setDaily(result.daily);
    }
  }, [loading, auth.loggedIn, me, daily, setMe, setDaily]);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!auth.loggedIn) {
    return (
      <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <LoginScreen
          onLogin={(next) => {
            claimed.current = false;
            setAuth(next);
            if (next.name) setMe((prev) => ({ ...prev, name: next.name }));
          }}
        />
        <StatusBar style="auto" />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="room/[id]" options={{ title: 'Voice Room' }} />
        <Stack.Screen name="admin" options={{ title: 'Admin Panel' }} />
        <Stack.Screen name="+not-found" options={{ title: 'Not found' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
