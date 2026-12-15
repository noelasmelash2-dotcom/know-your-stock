import { Pressable, Text } from 'react-native';
import { s } from '@/components/ui';
import { useColors } from '@/lib/theme';
import { useWatchlist } from '@/lib/watchlist';

// Works without an account: saves to this browser, or to the account when logged in.
export function SaveButton({ symbol, name }: { symbol: string; name: string }) {
  const c = useColors();
  const w = useWatchlist();
  const saved = w.isSaved(symbol);
  return (
    <Pressable
      onPress={() => w.toggle({ symbol, name })}
      accessibilityRole="button"
      accessibilityState={{ selected: saved }}
      accessibilityLabel={saved ? `Remove ${symbol} from watchlist` : `Save ${symbol} to watchlist`}
      style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: saved ? c.accent : c.line, backgroundColor: saved ? c.accent : 'transparent', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
    >
      <Text style={[s.label, { color: saved ? c.onAccent : c.ink }]}>{saved ? '★ Saved' : '☆ Save'}</Text>
    </Pressable>
  );
}
