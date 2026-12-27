import { DarkTheme, ThemeProvider } from 'expo-router';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { AuthProvider, useAuth } from '@/lib/auth';
import { loadApiUrl } from '@/lib/server';

const RoohTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: '#F2C14E',
    background: '#0B0910',
    card: '#17131F',
    text: '#F6F1E4',
    border: '#2C2438',
    notification: '#F2C14E',
  },
};

function AuthGate() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    loadApiUrl();
  }, []);

  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === 'auth';
    if (!user && !inAuth) {
      router.replace('/auth/login');
    } else if (user && inAuth) {
      router.replace('/(tabs)');
    }
  }, [user, loading, segments, router]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0B0910', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#F2C14E" size="large" />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#0B0910' },
        headerTintColor: '#F6F1E4',
        headerTitleAlign: 'center',
        contentStyle: { backgroundColor: '#0B0910' },
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="auth/login" options={{ headerShown: false }} />
      <Stack.Screen name="auth/register" options={{ headerShown: false }} />
      <Stack.Screen name="room/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="agent/[id]" options={{ title: 'Rooh Coins Agent' }} />
      <Stack.Screen name="agent-orders" options={{ title: 'Agent Orders' }} />
      <Stack.Screen name="invite" options={{ title: 'Invite Friends' }} />
      <Stack.Screen name="+not-found" options={{ title: 'Not found' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider value={RoohTheme}>
      <AuthProvider>
        <AuthGate />
      </AuthProvider>
      <StatusBar style="light" />
    </ThemeProvider>
  );
}
