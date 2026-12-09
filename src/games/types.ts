import type React from 'react';
import type { Difficulty, GameCategory, GameId, MistakeItem } from '../types';

export interface GameSessionAPI {
  difficulty: Difficulty;
  isDailyBonus: boolean;
  isPaused: boolean;
  hearts: number;
  maxHearts: number;
  score: number;
  combo: number;
  multiplier: number;
  elapsedSec: number;
  registerCorrect: (basePoints: number, wordId?: string) => void;
  registerWrong: (mistake: MistakeItem, wordId?: string, deductHeart?: boolean) => void;
  setProgress: (current: number, total: number) => void;
  completeGame: (override?: { customCorrectCount?: number; customTotalCount?: number }) => void;
}

export interface GameComponentProps {
  session: GameSessionAPI;
}

export interface GameRegistryEntry {
  id: GameId;
  title: string;
  shortDesc: string;
  emoji: string;
  gradient: string;
  accentHex: string;
  category: Exclude<GameCategory, 'all'>;
  xpRange: string;
  tag?: 'YANGI' | 'Mashhur';
  component: React.FC<GameComponentProps>;
}
