export type MemoryGameId =
  | 'memory-match'
  | 'number-memory'
  | 'sequence-simon'
  | 'grid-pattern'
  | 'word-memory'
  | 'spot-change'
  | 'n-back'
  | 'flash-count'
  | 'auditory-memory'
  | 'memory-palace';

export type MemoryType = 'visual' | 'auditory' | 'working' | 'numbers' | 'words';

export type MemoryDifficulty = 'easy' | 'medium' | 'hard';

export interface MemoryGameMeta {
  id: MemoryGameId;
  title: string;
  emoji: string;
  shortDesc: string;
  memoryType: MemoryType;
  memoryTypeLabel: string;
  sortOrder: number;
  active: boolean;
  coverImageUrl?: string;
}

export interface MemoryResultItem {
  id: string;
  userId: string;
  userName?: string;
  gameId: MemoryGameId;
  difficulty: MemoryDifficulty;
  memoryType: MemoryType;
  score: number;
  accuracy: number;
  durationSec: number;
  heartsLeft: number;
  stageReached: number;
  avgReactionMs?: number;
  won: boolean;
  stars: 0 | 1 | 2 | 3;
  xpEarned: number;
  createdAt: string;
}

export interface MemoryTypeBreakdown {
  type: MemoryType;
  label: string;
  score: number; // 0..100
  played: number;
  avgAccuracy: number;
}

export interface MemoryAchievement {
  id: string;
  title: string;
  description: string;
  emoji: string;
  unlocked: boolean;
}

export interface MemoryLessonQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MemoryLessonInteractiveDrill {
  type: 'loci-pair' | 'chunking' | 'association' | 'story-chain' | 'spacing' | 'focus-scan';
  prompt: string;
  items: string[];
  answerHint: string;
}

export interface MemoryLesson {
  id: string;
  title: string;
  emoji: string;
  summary: string;
  durationMin: number;
  sortOrder: number;
  published: boolean;
  contentMd: string;
  drill: MemoryLessonInteractiveDrill;
  quiz: MemoryLessonQuizQuestion[];
  updatedAt?: string;
}

export interface DailyMemoryPlanItem {
  gameId: MemoryGameId;
  title: string;
  emoji: string;
  memoryType: MemoryType;
  memoryTypeLabel: string;
  completed: boolean;
}

export interface MemoryStatsSummary {
  memoryScore: number; // 0..1000
  weeklyGrowthPct: number;
  streak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  totalPlayed: number;
  totalWon: number;
  dailyGoalDone: boolean;
  dailyPlan: DailyMemoryPlanItem[];
  typeBreakdown: MemoryTypeBreakdown[];
  personalRecords: Record<MemoryGameId, { highScore: number; bestAccuracy: number; played: number }>;
  adaptiveDifficulty: Record<MemoryGameId, MemoryDifficulty>;
  completedLessonIds: string[];
  lessonScores: Record<string, number>;
  achievements: MemoryAchievement[];
}

export interface MemoryMistakeItem {
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
}
