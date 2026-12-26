import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { getAuth, onAuthStateChanged } from '@react-native-firebase/auth';
import { ActivityIndicator, useColorScheme, View } from 'react-native';

import { CreateIdScreen } from '@/components/create-id-screen';
import { CreateRoomScreen } from '@/components/create-room-screen';
import { LoginScreen } from '@/components/login-screen';
import { useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { applyDailyLogin, normalizeVip, type DailyState } from '@/lib/demo';
import { DEFAULT_AUTH, DEFAULT_ME, SEED_ROOMS } from '@/lib/seed';
import type { Auth, Room, User } from '@/lib/types';

export default function RootLayout() {
  const scheme = useColorScheme();
  const colors = useColors();
  const [auth, setAuth, authStatus] = usePersistentState<Auth>('auth', DEFAULT_AUTH);
  const [me, setMe, meStatus] = usePersistentState<User>('me', DEFAULT_ME);
  const [rooms, setRooms, roomsStatus] = usePersistentState<Room[]>('rooms', SEED_ROOMS);
  const [daily, setDaily, dailyStatus] = usePersistentState<DailyState>('demo-daily-reward', {
    lastClaimDate: null,
    streak: 0,
  });
  const claimed = useRef(false);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);

  // Firebase is the source of truth: old local preview sessions cannot bypass OTP.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(getAuth(), (firebaseUser) => {
      if (firebaseUser) {
        setAuth((previous) => ({
          ...previous,
          loggedIn: true,
          method: 'phone',
          phone: firebaseUser.phoneNumber,
          firebaseUid: firebaseUser.uid,
          name: firebaseUser.displayName || previous.name || `User ${(firebaseUser.phoneNumber || '').slice(-4)}`,
          at: previous.at || new Date().toISOString(),
        }));
      } else {
        setAuth(DEFAULT_AUTH);
      }
      setFirebaseAuthReady(true);
    });
    return unsubscribe;
  }, [setAuth]);

  const loading =
    !firebaseAuthReady || authStatus === 'loading' || meStatus === 'loading' || dailyStatus === 'loading' || roomsStatus === 'loading';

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

  // Step 1: login.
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

  // Step 2: create the ID with an email.
  if (!auth.uid) {
    return (
      <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <CreateIdScreen
          defaultName={auth.name || me.name}
          onCreated={(email, name, uid) => {
            setAuth((prev) => ({ ...prev, email, uid, name }));
            setMe((prev) => ({ ...prev, name, uid }));
          }}
        />
        <StatusBar style="auto" />
      </ThemeProvider>
    );
  }

  // Step 3: create the user's own room.
  if (!auth.roomId) {
    return (
      <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <CreateRoomScreen
          hostName={me.name}
          onCreated={(room) => {
            setRooms((prev) => [room, ...prev]);
            setAuth((prev) => ({ ...prev, roomId: room.id }));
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
        <Stack.Screen name="room/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="admin" options={{ title: 'Admin Panel' }} />
        <Stack.Screen name="+not-found" options={{ title: 'Not found' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
