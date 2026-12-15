import { Stack } from 'expo-router';
import Head from 'expo-router/head';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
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
  // Visitor counts (Vercel Web Analytics: no cookies). Does nothing until it is
  // switched on in the Vercel dashboard, and never runs on phones' native apps.
  useEffect(() => {
    if (Platform.OS === 'web' && !__DEV__) import('@vercel/analytics').then((a) => a.inject()).catch(() => {});
  }, []);
  return (
    <AuthProvider>
    <LevelProvider>
      {/* What phones need to install the site like an app ("Add to Home Screen"). */}
      <Head>
        <meta name="description" content="Understand any stock before you buy it: plain-English explanations, a scorecard, live prices and charts." />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content={c.bg} />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Know Your Stock" />
      </Head>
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
