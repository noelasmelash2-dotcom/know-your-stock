import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { BackBar } from '@/components/BackBar';
import { Body, Card, Heading, s } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useColors } from '@/lib/theme';

export default function Account() {
  const c = useColors();
  const auth = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const submit = async () => {
    if (!email.trim() || !password) { setMsg('Enter your email and a password.'); return; }
    setBusy(true); setMsg('');
    const err = mode === 'login' ? await auth.signIn(email.trim(), password) : await auth.signUp(email.trim(), password);
    setBusy(false);
    if (err) setMsg(err);
    else { setPassword(''); }
  };

  const field = {
    fontSize: 17, minHeight: 50, borderWidth: 1, borderColor: c.line, borderRadius: 12,
    paddingHorizontal: 14, color: c.ink, backgroundColor: c.card,
  } as const;

  let body;
  if (!auth.enabled) {
    body = (
      <Card>
        <Body>Accounts are coming soon. You'll be able to sign up, save stocks to a watchlist and see them on any device.</Body>
      </Card>
    );
  } else if (!auth.ready) {
    body = <ActivityIndicator color={c.accent} />;
  } else if (auth.email) {
    body = (
      <>
        <Card>
          <Text style={[s.small, { color: c.mute }]}>Logged in as</Text>
          <Text style={[s.label, { color: c.ink }]}>{auth.email}</Text>
        </Card>
        <Heading>Your watchlist</Heading>
        <Card>
          {auth.watchlist.length === 0 ? (
            <Body muted>Nothing saved yet. Tap the ☆ on any stock or ETF page to add it here.</Body>
          ) : (
            auth.watchlist.map((w, i) => (
              <Pressable
                key={w.symbol}
                onPress={() => router.push({ pathname: '/stock/[symbol]', params: { symbol: w.symbol } })}
                accessibilityRole="button"
                style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderColor: c.line }}
              >
                <Text style={{ fontWeight: '800', color: c.ink, width: 60 }}>{w.symbol}</Text>
                <Text style={[s.body, { color: c.ink, flex: 1 }]} numberOfLines={1}>{w.name}</Text>
                <Text style={{ fontSize: 20, color: c.mute }}>›</Text>
              </Pressable>
            ))
          )}
        </Card>
        <Pressable
          onPress={auth.signOut}
          accessibilityRole="button"
          style={{ marginTop: 20, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={[s.label, { color: c.ink }]}>Log out</Text>
        </Pressable>
      </>
    );
  } else {
    body = (
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card }} accessibilityRole="tablist">
          {(['login', 'signup'] as const).map((k) => {
            const on = mode === k;
            return (
              <Pressable
                key={k}
                onPress={() => { setMode(k); setMsg(''); }}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={{ flex: 1, minHeight: 44, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.accent : 'transparent' }}
              >
                <Text style={[s.label, { color: on ? c.onAccent : c.mute }]}>{k === 'login' ? 'Log in' : 'Sign up'}</Text>
              </Pressable>
            );
          })}
        </View>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          placeholderTextColor={c.mute}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          accessibilityLabel="Email"
          style={field}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder={mode === 'signup' ? 'Create a password (6+ characters)' : 'Password'}
          placeholderTextColor={c.mute}
          secureTextEntry
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          textContentType={mode === 'signup' ? 'newPassword' : 'password'}
          onSubmitEditing={submit}
          accessibilityLabel="Password"
          style={field}
        />
        <Pressable
          onPress={submit}
          disabled={busy}
          accessibilityRole="button"
          style={{ minHeight: 50, borderRadius: 12, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.6 : 1 }}
        >
          <Text style={[s.label, { color: c.onAccent }]}>{busy ? 'One moment…' : mode === 'login' ? 'Log in' : 'Create account'}</Text>
        </Pressable>
        {msg ? <Body>{msg}</Body> : null}
        <Body muted>{mode === 'signup' ? 'An account lets you save stocks to a watchlist and see them on any device. It\'s free.' : 'Log in to see your saved stocks.'}</Body>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <BackBar title="Account" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 48, maxWidth: 520, width: '100%', alignSelf: 'center', gap: 12 }}>
        <Text style={{ fontSize: 32, lineHeight: 36, fontWeight: '800', color: c.ink, letterSpacing: -0.5 }}>
          {auth.email ? 'Your account' : mode === 'signup' ? 'Create your account' : 'Welcome back'}
        </Text>
        {body}
      </ScrollView>
    </View>
  );
}
