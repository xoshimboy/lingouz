import type {
  CEFRLevel,
  Difficulty,
  GameId,
  WordItem,
  WordProgress,
} from '../types';

export interface LevelThreshold {
  level: CEFRLevel;
  title: string;
  minXp: number;
}

export const LEVEL_THRESHOLDS: LevelThreshold[] = [
  { level: 'A1', title: 'Beginner', minXp: 0 },
  { level: 'A2', title: 'Elementary', minXp: 400 },
  { level: 'B1', title: 'Intermediate', minXp: 1000 },
  { level: 'B2', title: 'Upper-Intermediate', minXp: 2000 },
  { level: 'C1', title: 'Advanced', minXp: 3500 },
  { level: 'C2', title: 'Proficiency', minXp: 5500 },
];

export interface LevelInfo {
  level: CEFRLevel;
  title: string;
  currentThreshold: number;
  nextLevel: CEFRLevel | null;
  nextThreshold: number | null;
  xpToNext: number;
  progressPct: number;
  completedLevels: CEFRLevel[];
}

export function calculateLevel(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let idx = 0;
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (safeXp >= LEVEL_THRESHOLDS[i].minXp) {
      idx = i;
      break;
    }
  }
  const current = LEVEL_THRESHOLDS[idx];
  const next = idx < LEVEL_THRESHOLDS.length - 1 ? LEVEL_THRESHOLDS[idx + 1] : null;
  const completedLevels = LEVEL_THRESHOLDS.slice(0, idx).map((t) => t.level);

  if (!next) {
    return {
      level: current.level,
      title: current.title,
      currentThreshold: current.minXp,
      nextLevel: null,
      nextThreshold: null,
      xpToNext: 0,
      progressPct: 100,
      completedLevels,
    };
  }

  const span = next.minXp - current.minXp;
  const gained = safeXp - current.minXp;
  const progressPct = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));

  return {
    level: current.level,
    title: current.title,
    currentThreshold: current.minXp,
    nextLevel: next.level,
    nextThreshold: next.minXp,
    xpToNext: Math.max(0, next.minXp - safeXp),
    progressPct,
    completedLevels,
  };
}

export function getTodayDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateDiffDays(fromStr: string, toStr: string): number {
  const [fy, fm, fd] = fromStr.split('-').map(Number);
  const [ty, tm, td] = toStr.split('-').map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 0;
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / (1000 * 60 * 60 * 24));
}

export function calculateStreak(
  lastPlayDate: string,
  currentStreak: number,
  todayStr: string
): { streak: number; updatedLastPlayDate: string; isNewDay: boolean } {
  if (!lastPlayDate) {
    return { streak: 1, updatedLastPlayDate: todayStr, isNewDay: true };
  }
  const diff = parseDateDiffDays(lastPlayDate, todayStr);
  if (diff <= 0) {
    return {
      streak: Math.max(1, currentStreak),
      updatedLastPlayDate: todayStr,
      isNewDay: false,
    };
  }
  if (diff === 1) {
    return {
      streak: currentStreak + 1,
      updatedLastPlayDate: todayStr,
      isNewDay: true,
    };
  }
  return {
    streak: 1,
    updatedLastPlayDate: todayStr,
    isNewDay: true,
  };
}

export function calculateAccuracy(correctAnswers: number, totalAnswers: number): number {
  if (totalAnswers <= 0) return 0;
  const pct = (Math.max(0, correctAnswers) / totalAnswers) * 100;
  return Math.min(100, Math.max(0, Math.round(pct)));
}

export function computeGameWin(accuracy: number, heartsLeft: number): boolean {
  return accuracy >= 60 && heartsLeft > 0;
}

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  levelRangeLabel: string;
  levels: CEFRLevel[];
  multiplier: number;
  lives: number;
  quizSeconds: number;
  gridRows: number;
  gridCols: number;
}

export function getDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
  switch (difficulty) {
    case 'easy':
      return {
        id: 'easy',
        label: 'Oson',
        levelRangeLabel: 'A1–A2',
        levels: ['A1', 'A2'],
        multiplier: 1,
        lives: 4,
        quizSeconds: 12,
        gridRows: 3,
        gridCols: 4,
      };
    case 'medium':
      return {
        id: 'medium',
        label: "O'rta",
        levelRangeLabel: 'B1–B2',
        levels: ['B1', 'B2'],
        multiplier: 1.5,
        lives: 3,
        quizSeconds: 10,
        gridRows: 4,
        gridCols: 4,
      };
    case 'hard':
      return {
        id: 'hard',
        label: 'Qiyin',
        levelRangeLabel: 'C1–C2',
        levels: ['C1', 'C2'],
        multiplier: 2,
        lives: 2,
        quizSeconds: 8,
        gridRows: 4,
        gridCols: 5,
      };
  }
}

export function levenshteinDistance(a: string, b: string): number {
  const s = a.trim().toLowerCase();
  const t = b.trim().toLowerCase();
  const m = s.length;
  const n = t.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export interface DictationCharDiff {
  char: string;
  status: 'match' | 'wrong' | 'missing';
}

export function calculateDictationResult(
  rawInput: string,
  rawTarget: string
): { accuracy: number; isExact: boolean; isPartial: boolean; diffs: DictationCharDiff[] } {
  const input = rawInput.trim().toLowerCase().replace(/\s+/g, ' ');
  const target = rawTarget.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!target) return { accuracy: 0, isExact: false, isPartial: false, diffs: [] };
  if (!input) {
    return {
      accuracy: 0,
      isExact: false,
      isPartial: false,
      diffs: target.split('').map((char) => ({ char, status: 'missing' })),
    };
  }

  const dist = levenshteinDistance(input, target);
  const maxLen = Math.max(input.length, target.length);
  const accuracy = Math.max(0, Math.round(((maxLen - dist) / maxLen) * 100));
  const diffs: DictationCharDiff[] = target.split('').map((targetChar, i) => {
    const userChar = input[i];
    if (!userChar) return { char: targetChar, status: 'missing' };
    if (userChar === targetChar) return { char: targetChar, status: 'match' };
    return { char: targetChar, status: 'wrong' };
  });

  return {
    accuracy,
    isExact: input === target,
    isPartial: input !== target && accuracy >= 65,
    diffs,
  };
}

export type WordleTileState = 'correct' | 'present' | 'absent';

export function evaluateWordleGuess(guess: string, target: string): WordleTileState[] {
  const g = guess.toUpperCase().split('');
  const t = target.toUpperCase().split('');
  const result: WordleTileState[] = Array(t.length).fill('absent');
  const remaining: Record<string, number> = {};

  for (let i = 0; i < t.length; i++) {
    if (g[i] === t[i]) {
      result[i] = 'correct';
    } else {
      remaining[t[i]] = (remaining[t[i]] || 0) + 1;
    }
  }

  for (let i = 0; i < g.length; i++) {
    if (result[i] === 'correct') continue;
    const ch = g[i];
    if (remaining[ch] && remaining[ch] > 0) {
      result[i] = 'present';
      remaining[ch] -= 1;
    }
  }

  return result;
}

export function hashDateSeed(dateStr: string): number {
  let hash = 2166136261;
  for (let i = 0; i < dateStr.length; i++) {
    hash ^= dateStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

export function getDailyGameId(dateStr: string, gameIds: GameId[]): GameId {
  const idx = hashDateSeed(dateStr) % gameIds.length;
  return gameIds[idx];
}

export function getDailyWordleWord(words: WordItem[], dateStr: string): WordItem {
  const fiveLetter = words.filter((w) => /^[a-zA-Z]{5}$/.test(w.en.trim()));
  const pool = fiveLetter.length > 0 ? fiveLetter : words;
  const idx = hashDateSeed(`wordle-${dateStr}`) % pool.length;
  return pool[idx];
}

export function selectSpacedRepetitionWords(
  words: WordItem[],
  progressMap: Record<string, WordProgress>,
  difficulty: Difficulty,
  count: number
): WordItem[] {
  const config = getDifficultyConfig(difficulty);
  const matching = words.filter((w) => config.levels.includes(w.level));
  const pool = matching.length >= count ? matching : words;

  const scored = pool.map((word) => {
    const p = progressMap[word.id];
    let priority = 0;
    if (!p) {
      priority = 50; // unseen words get high priority
    } else {
      const wrongWeight = p.wrongCount * 30;
      const masteryPenalty = p.correctCount >= 3 ? -60 : -p.correctCount * 12;
      priority = 30 + wrongWeight + masteryPenalty;
    }
    return { word, priority, tieBreaker: Math.random() };
  });

  scored.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return a.tieBreaker - b.tieBreaker;
  });

  return scored.slice(0, count).map((item) => item.word);
}

export function getGreetingByHour(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Xayrli tong';
  if (hour >= 12 && hour < 18) return 'Xayrli kun';
  return 'Xayrli kech';
}

export function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function getWeekdayIndexMonFirst(date: Date = new Date()): number {
  const jsDay = date.getDay(); // 0=Sun, 1=Mon..6=Sat
  return jsDay === 0 ? 6 : jsDay - 1;
}

export function calculateTranscriptSimilarity(transcript: string, target: string): number {
  const cleanA = transcript.toLowerCase().replace(/[^a-z\s]/g, '').trim();
  const cleanB = target.toLowerCase().replace(/[^a-z\s]/g, '').trim();
  if (!cleanA || !cleanB) return 0;
  if (cleanA === cleanB) return 100;
  if (cleanA.includes(cleanB)) return 92;
  const dist = levenshteinDistance(cleanA, cleanB);
  const maxLen = Math.max(cleanA.length, cleanB.length);
  return Math.max(0, Math.round(((maxLen - dist) / maxLen) * 100));
}
