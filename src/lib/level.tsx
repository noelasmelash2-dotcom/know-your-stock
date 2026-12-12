import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { load, save } from './storage';
import type { Level } from './types';

const KEY = 'kys.level';
const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced'];
const Ctx = createContext<{ level: Level; setLevel: (l: Level) => void }>({ level: 'beginner', setLevel: () => {} });

export function LevelProvider({ children }: { children: ReactNode }) {
  const [level, set] = useState<Level>('beginner');
  // Read after mount so the server-rendered page and the first client render match.
  useEffect(() => {
    const saved = load<Level>(KEY, 'beginner');
    if (LEVELS.includes(saved)) set(saved);
  }, []);
  const setLevel = (l: Level) => { set(l); save(KEY, l); };
  return <Ctx.Provider value={{ level, setLevel }}>{children}</Ctx.Provider>;
}

export const useLevel = () => useContext(Ctx);
