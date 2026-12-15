// "Add to Home Screen" banner (website only). Android/desktop Chrome get a real
// Install button; iPhone Safari gets the two taps it needs. Hidden once
// installed or dismissed.
import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { s } from '@/components/ui';
import { load, save } from '@/lib/storage';
import { useColors } from '@/lib/theme';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const KEY = 'kys.install.dismissed';

export function InstallPrompt() {
  const c = useColors();
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;
    if (standalone || load<boolean>(KEY, false)) return;
    const ua = navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/.test(ua) && /Safari/.test(ua) && !/CriOS|FxiOS/.test(ua);
    if (isIos) { setIos(true); setHidden(false); }
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as InstallEvent); setHidden(false); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  if (hidden || (!evt && !ios)) return null;
  const dismiss = () => { save(KEY, true); setHidden(true); };
  const install = async () => {
    if (!evt) return;
    await evt.prompt();
    await evt.userChoice.catch(() => null);
    setEvt(null); setHidden(true);
  };

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[s.label, { color: c.ink }]}>Put Know Your Stock on your home screen</Text>
        <Text style={[s.small, { color: c.mute }]}>
          {ios ? 'Tap the Share button below, then "Add to Home Screen". It opens like an app.' : 'It opens like an app, with no download from the app store.'}
        </Text>
      </View>
      {evt ? (
        <Pressable onPress={install} accessibilityRole="button" style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: c.accent, justifyContent: 'center' }}>
          <Text style={[s.label, { color: c.onAccent }]}>Install</Text>
        </Pressable>
      ) : null}
      <Pressable onPress={dismiss} accessibilityRole="button" accessibilityLabel="Hide this tip" hitSlop={10} style={{ minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 20, color: c.mute }}>×</Text>
      </Pressable>
    </View>
  );
}
