// "Share" makes a scorecard image for TikTok, Instagram and friends. On phones
// it opens the share sheet with the image; on computers it downloads it.
import { useState } from 'react';
import { Platform, Pressable, Share, Text } from 'react-native';
import { s } from '@/components/ui';
import { makeShareCard } from '@/lib/shareCard';
import { useColors } from '@/lib/theme';
import type { StockData } from '@/lib/types';

export function ShareButton({ data }: { data: StockData }) {
  const c = useColors();
  const [busy, setBusy] = useState(false);
  const site = typeof location !== 'undefined' ? location.host : 'know-your-stock.vercel.app';
  const link = typeof location !== 'undefined' ? `${location.origin}/stock/${data.symbol}` : `https://${site}/stock/${data.symbol}`;
  const text = `${data.name} (${data.symbol}) explained in plain English`;

  const share = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (Platform.OS !== 'web') { await Share.share({ message: `${text}: ${link}` }); return; }
      const blob = await makeShareCard(data, site);
      if (!blob) return;
      const file = new File([blob], `${data.symbol}-know-your-stock.png`, { type: 'image/png' });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: text, text: `${text}: ${link}` }).catch(() => {});
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Pressable
      onPress={share}
      accessibilityRole="button"
      accessibilityLabel={`Share a scorecard image of ${data.symbol}`}
      style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: c.line, justifyContent: 'center', opacity: pressed || busy ? 0.6 : 1 })}
    >
      <Text style={[s.label, { color: c.ink }]}>{busy ? 'Making…' : '↗ Share'}</Text>
    </Pressable>
  );
}
