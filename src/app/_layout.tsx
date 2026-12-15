import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '@/lib/auth';
import { LevelProvider } from '@/lib/level';
import { ThemeProvider, useColors } from '@/lib/theme';

export default function RootLayout() {
  return (
    <ThemeProvider>
      <Root />
    </ThemeProvider>
  );
}

function Root() {
  const c = useColors();
  return (
    <AuthProvider>
    <LevelProvider>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.bg },
          headerTintColor: c.ink,
          headerShadowVisible: false,
          headerShown: false,
          contentStyle: { backgroundColor: c.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Know Your Stock', headerShown: false }} />
        <Stack.Screen name="stock/[symbol]" options={{ title: '', headerShown: false }} />
      </Stack>
    </LevelProvider>
    </AuthProvider>
  );
}
