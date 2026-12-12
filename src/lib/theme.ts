import { useColorScheme } from 'react-native';

const light = { bg: '#ffe3dc', card: '#fff4f0', ink: '#1a1817', mute: '#5e5350', teal: '#0d7680', claret: '#990f3d', line: '#e9c3b8', onTeal: '#ffffff' };
const dark = { bg: '#1c1512', card: '#2a201c', ink: '#f6ece8', mute: '#b9aaa4', teal: '#4fb3bc', claret: '#ff6f96', line: '#3d2f2a', onTeal: '#0b1f21' };

export type Colors = typeof light;
export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}
