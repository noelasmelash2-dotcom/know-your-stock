import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Level } from './types';

const Ctx = createContext<{ level: Level; setLevel: (l: Level) => void }>({ level: 'beginner', setLevel: () => {} });

export function LevelProvider({ children }: { children: ReactNode }) {
  const [level, setLevel] = useState<Level>('beginner');
  return <Ctx.Provider value={{ level, setLevel }}>{children}</Ctx.Provider>;
}

export const useLevel = () => useContext(Ctx);
