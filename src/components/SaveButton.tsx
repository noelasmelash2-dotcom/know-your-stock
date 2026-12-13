import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { s } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useColors } from '@/lib/theme';

export function SaveButton({ symbol, name }: { symbol: string; name: string }) {
  const c = useColors();
  const auth = useAuth();
  if (!auth.enabled) return null;
  const saved = auth.isSaved(symbol);
  const onPress = () => (auth.email ? auth.toggleSaved({ symbol, name }) : router.push('/account'));
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: saved }}
      accessibilityLabel={saved ? `Remove ${symbol} from watchlist` : `Save ${symbol} to watchlist`}
      style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: saved ? c.accent : c.line, backgroundColor: saved ? c.accent : 'transparent', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
    >
      <Text style={[s.label, { color: saved ? c.onAccent : c.ink }]}>{saved ? '★ Saved' : '☆ Save'}</Text>
    </Pressable>
  );
}
