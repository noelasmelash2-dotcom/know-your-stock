import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform, useColorScheme } from 'react-native';

// Light = "Clean", dark = "Midnight" (picked by noel from the look mock-ups).
const light = {
  bg: '#ffffff', card: '#f5f6f8', ink: '#0f1115', mute: '#6b7280', line: '#e5e7eb',
  accent: '#0f1115', onAccent: '#ffffff', up: '#0a8f4e', down: '#d92d20', risk: '#e8590c',
};
const dark = {
  bg: '#0b0f1a', card: '#131a2a', ink: '#e8ecf5', mute: '#8a93a8', line: '#222b3f',
  accent: '#3de0c5', onAccent: '#05201b', up: '#3de0c5', down: '#ff6b81', risk: '#f5c84c',
};

export type Colors = typeof light;
const ThemeContext = createContext<Colors>(light);

/**
 * The website is pre-rendered on the server, which can't know the visitor's
 * theme, so it renders light. The browser must render the same thing first
 * (or React keeps the server's colors), then switch to dark right after.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const scheme = useColorScheme();
  const [mounted, setMounted] = useState(Platform.OS !== 'web');
  useEffect(() => setMounted(true), []);
  const colors = mounted && scheme === 'dark' ? dark : light;
  return createElement(ThemeContext.Provider, { value: colors }, children);
}

export function useColors(): Colors {
  return useContext(ThemeContext);
}
