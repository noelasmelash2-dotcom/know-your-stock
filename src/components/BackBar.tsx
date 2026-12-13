import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { s } from '@/components/ui';
import { useColors } from '@/lib/theme';

/** Always-visible bar at the top of inner pages with a clear way back home. */
export function BackBar({ title, right }: { title?: string; right?: ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const goHome = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: c.bg, borderBottomWidth: 1, borderColor: c.line }}>
      <View style={{ maxWidth: 760, width: '100%', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, minHeight: 52 }}>
        <Pressable
          onPress={goHome}
          accessibilityRole="button"
          accessibilityLabel="Back to the market"
          hitSlop={8}
          style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 6, opacity: pressed ? 0.6 : 1 })}
        >
          <Text style={{ fontSize: 22, color: c.ink, marginTop: -2 }}>‹</Text>
          <Text style={[s.label, { color: c.ink }]}>Back to the market</Text>
        </Pressable>
        <View style={{ marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 8 }}>
          {title ? <Text style={[s.label, { color: c.mute }]} numberOfLines={1}>{title}</Text> : null}
          {right}
        </View>
      </View>
    </View>
  );
}
