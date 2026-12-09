export type TabId = 'home' | 'games' | 'xotira' | 'lessons' | 'dictionary';

export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type SnowIntensity = 'low' | 'medium' | 'high';

export type BuiltInTrackId = 'winter-night' | 'snowfall' | 'new-year';

export type GameId =
  | 'memory-match'
  | 'speed-quiz'
  | 'listening-dictation'
  | 'word-scramble'
  | 'sentence-builder'
  | 'pronunciation-coach'
  | 'true-false-blitz';

export type GameCategory = 'all' | 'vocabulary' | 'listening' | 'grammar' | 'pronunciation';

export interface UserProfile {
  id?: string;
  telegramId?: string;
  username?: string;
  email?: string | null;
  name: string;
  avatar: string;
  xp: number;
  level: CEFRLevel;
  streak: number;
  lastPlayDate: string; // YYYY-MM-DD
  coins: number;
  dailyGoalMinutes: 10 | 20 | 30 | 45;
  todayMinutes: number;
  isAdmin?: boolean;
  adminRole?: 'owner' | 'admin' | 'moderator' | null;
}

export interface UserStats {
  totalXp: number;
  wordsMastered: number;
  lessonsCompleted: number;
  gamesPlayed: number;
  gamesWon: number;
  correctAnswers: number;
  totalAnswers: number;
  accuracy: number;
  bestStreak: number;
}

export interface GameStat {
  played: number;
  won: number;
  highScore: number;
  bestTime: number | null; // seconds
  totalXp: number;
  lastPlayed: string | null;
}

export interface WordProgress {
  correctCount: number;
  wrongCount: number;
  lastSeen: string;
}

export interface GameHistoryItem {
  id: string;
  gameId: GameId;
  score: number;
  xp: number;
  accuracy: number;
  duration: number; // seconds
  won: boolean;
  difficulty: Difficulty;
  date: string; // ISO string
  winterBonusXp?: number;
}

export interface DailyChallenge {
  id: string;
  title: string;
  type: 'play_game' | 'learn_words' | 'pronunciation';
  target: number;
  progress: number;
  xpReward: number;
  claimed: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  emoji: string;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface WeeklyDay {
  day: string; // Du, Se, Ch, Pa, Ju, Sh, Ya
  dayIndex: number; // 0 (Mon) .. 6 (Sun)
  minutes: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  avatar: string;
  weeklyXp: number;
  totalXp?: number;
  level: CEFRLevel;
  isUser?: boolean;
  rank?: number;
  rankChange?: number; // +N moved up, -N moved down, 0 same
}

export interface WordItem {
  id: string;
  en: string;
  uz: string;
  level: CEFRLevel;
  category: string;
  example: string;
  exampleUz: string;
  ipa: string;
  published?: boolean;
}

export interface SentenceItem {
  id: string;
  en: string;
  uz: string;
  level: CEFRLevel;
  grammarNote: string;
  words: string[];
  published?: boolean;
}

export interface LessonItem {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  level: CEFRLevel;
  progress: number; // 0..100
  durationMin: number;
  topics: string[];
  practiceWords: string[];
  grammarTip: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  emoji: string;
}

export interface MistakeItem {
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  audioText?: string;
}

export interface GameResultInput {
  gameId: GameId;
  score: number;
  xpEarned: number;
  coinsEarned: number;
  correctCount: number;
  totalCount: number;
  heartsLeft: number;
  durationSec: number;
  difficulty: Difficulty;
  wordOutcomes: Array<{ wordId: string; correct: boolean }>;
  isPronunciationGame?: boolean;
  sessionToken?: string;
  idempotencyKey?: string;
}

export interface MetricHistoryPoint {
  day: string;
  xp: number;
  words: number;
  lessons: number;
  accuracy: number;
}

export interface SoundAssetConfig {
  key: string;
  label: string;
  text: string;
  voice: string;
  enabled: boolean;
  volume: number;
  audioUrl?: string | null;
  customAudioUrl?: string | null;
  updatedAt?: string;
}

export interface MusicTrackMeta {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  coverImageUrl?: string;
  source: 'synth' | 'local';
  url?: string;
}
