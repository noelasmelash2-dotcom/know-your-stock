import { Link, Stack } from 'expo-router';
import { BackBar } from '@/components/BackBar';
import { Text, View } from 'react-native';
import { Body, s } from '@/components/ui';
import { useColors } from '@/lib/theme';

export default function NotFound() {
  const c = useColors();
  return (
    <View style={{ flex: 1 }}>
    <BackBar />
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
      <Stack.Screen options={{ title: 'Page not found' }} />
      <Text style={{ fontSize: 28, fontWeight: '800', color: c.ink }}>This page doesn't exist</Text>
      <Body muted>The link may be broken or the stock may have moved.</Body>
      <Link href="/" style={[s.label, { color: c.ink, textDecorationLine: 'underline', paddingVertical: 12 }]}>
        Back to search
      </Link>
    </View>
    </View>
  );
}
