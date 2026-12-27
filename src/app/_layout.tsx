import { DarkTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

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

export default function RootLayout() {
  return (
    <ThemeProvider value={RoohTheme}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#0B0910' },
          headerTintColor: '#F6F1E4',
          headerTitleAlign: 'center',
          contentStyle: { backgroundColor: '#0B0910' },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="room/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="agent/[id]" options={{ title: 'Rooh Coins Agent' }} />
        <Stack.Screen name="+not-found" options={{ title: 'Not found' }} />
      </Stack>
      <StatusBar style="light" />
    </ThemeProvider>
  );
}
