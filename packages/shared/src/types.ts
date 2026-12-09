export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type GameId =
  | 'memory-match'
  | 'speed-quiz'
  | 'listening-dictation'
  | 'word-scramble'
  | 'sentence-builder'
  | 'pronunciation-coach'
  | 'true-false-blitz';

export interface SharedUser {
  id: string;
  telegramId: string;
  name: string;
  xp: number;
  level: CEFRLevel;
  streak: number;
  coins: number;
}
