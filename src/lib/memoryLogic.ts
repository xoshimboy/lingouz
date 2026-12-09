import type {
  DailyMemoryPlanItem,
  MemoryAchievement,
  MemoryDifficulty,
  MemoryGameId,
  MemoryGameMeta,
  MemoryResultItem,
  MemoryType,
  MemoryTypeBreakdown,
} from '../types/memory';

export const MEMORY_TYPE_LABELS: Record<MemoryType, string> = {
  visual: "Ko'rish",
  auditory: 'Eshitish',
  working: 'Ish xotirasi',
  numbers: 'Raqamlar',
  words: "So'zlar",
};

export function getMemoryDifficultyMultiplier(difficulty: MemoryDifficulty): number {
  if (difficulty === 'easy') return 1.0;
  if (difficulty === 'hard') return 1.5;
  return 1.25;
}

export function getMemoryDifficultyLabel(difficulty: MemoryDifficulty): string {
  if (difficulty === 'easy') return 'Oson';
  if (difficulty === 'hard') return "Qiyin";
  return "O'rta";
}

export function computeMemoryStars(won: boolean, accuracy: number): 0 | 1 | 2 | 3 {
  if (!won) return 0;
  if (accuracy >= 90) return 3;
  if (accuracy >= 75) return 2;
  return 1;
}

export function evaluateMemoryFinish(input: {
  difficulty: MemoryDifficulty;
  correctCount: number;
  totalCount: number;
  heartsLeft: number;
  durationSec: number;
  stageReached: number;
  rawScore?: number;
}): {
  accuracy: number;
  won: boolean;
  stars: 0 | 1 | 2 | 3;
  score: number;
  xpEarned: number;
  coinsEarned: number;
} {
  const safeTotal = Math.max(1, Math.min(250, Math.round(input.totalCount)));
  const safeCorrect = Math.max(0, Math.min(safeTotal, Math.round(input.correctCount)));
  const accuracy = Math.round((safeCorrect / safeTotal) * 100);
  const won = accuracy >= 60 && input.heartsLeft > 0;
  const stars = computeMemoryStars(won, accuracy);

  const mult = getMemoryDifficultyMultiplier(input.difficulty);
  const stageBonus = Math.max(0, Math.min(50, Math.round(input.stageReached))) * 45;
  const speedBonus = won ? Math.max(0, 180 - Math.min(180, Math.round(input.durationSec))) : 0;
  const computedBase = safeCorrect * 90 + stageBonus + speedBonus + (won ? 120 : 0);
  const requested = typeof input.rawScore === 'number' && Number.isFinite(input.rawScore)
    ? Math.max(0, Math.round(input.rawScore))
    : computedBase;
  const maxAllowed = Math.round((safeTotal * 220 + stageBonus + 400) * mult);
  const score = Math.min(maxAllowed, Math.max(computedBase > 0 ? Math.min(requested, computedBase + 250) : 0, Math.round(computedBase * mult)));

  const xpEarned = Math.min(
    450,
    Math.max(12, Math.round((score / 18 + safeCorrect * 2) * (won ? 1 : 0.45)))
  );
  const coinsEarned = won ? Math.max(5, Math.round(xpEarned / 10)) : 2;

  return { accuracy, won, stars, score, xpEarned, coinsEarned };
}

/**
 * Computes the overall Xotira Index (0..1000) from the latest 20 memory results:
 * combines accuracy, difficulty tier, win rate, and consistency.
 */
export function computeMemoryScore(results: MemoryResultItem[]): number {
  if (!results.length) return 0;
  const recent = results.slice(0, 20);

  let weightedSum = 0;
  let totalWeight = 0;
  for (let i = 0; i < recent.length; i++) {
    const r = recent[i];
    const recencyWeight = Math.max(0.45, 1 - i * 0.025);
    const diffBoost = r.difficulty === 'hard' ? 1.18 : r.difficulty === 'medium' ? 1.05 : 0.92;
    const winFactor = r.won ? 1 : 0.65;
    const entryQuality = Math.min(100, r.accuracy * diffBoost * winFactor);
    weightedSum += entryQuality * recencyWeight;
    totalWeight += recencyWeight;
  }

  const avgQuality = totalWeight > 0 ? weightedSum / totalWeight : 0;
  const volumeProgress = Math.min(1, recent.length / 10);
  const distinctTypes = new Set(recent.map((r) => r.memoryType)).size;
  const varietyFactor = 0.72 + (distinctTypes / 5) * 0.28;

  const index = Math.round(avgQuality * 10 * (0.35 + 0.65 * volumeProgress) * varietyFactor);
  return Math.max(0, Math.min(1000, index));
}

export function computeMemoryScoreGrowth(results: MemoryResultItem[], nowMs = Date.now()): number {
  if (results.length < 2) return 0;
  const weekMs = 7 * 86400_000;
  const currentWeek = results.filter((r) => nowMs - new Date(r.createdAt).getTime() <= weekMs);
  const prevWeek = results.filter((r) => {
    const age = nowMs - new Date(r.createdAt).getTime();
    return age > weekMs && age <= 2 * weekMs;
  });

  if (!currentWeek.length || !prevWeek.length) {
    const avgRecent = Math.round(
      currentWeek.reduce((s, r) => s + r.accuracy, 0) / Math.max(1, currentWeek.length)
    );
    return avgRecent >= 75 ? 12 : currentWeek.length > 0 ? 5 : 0;
  }

  const currScore = computeMemoryScore(currentWeek);
  const prevScore = computeMemoryScore(prevWeek);
  if (prevScore <= 0) return currScore > 0 ? 15 : 0;
  return Math.round(((currScore - prevScore) / prevScore) * 100);
}

/**
 * Deterministic daily 3-game training plan across different memory types.
 */
export function getDailyMemoryPlan(
  dateStr: string,
  games: MemoryGameMeta[],
  resultsToday: MemoryResultItem[]
): { items: DailyMemoryPlanItem[]; completedAll: boolean } {
  const activeGames = games.filter((g) => g.active);
  if (activeGames.length === 0) return { items: [], completedAll: false };

  let seed = 0;
  for (let i = 0; i < dateStr.length; i++) {
    seed = (seed * 31 + dateStr.charCodeAt(i)) >>> 0;
  }

  const byType = new Map<MemoryType, MemoryGameMeta[]>();
  for (const g of activeGames) {
    const list = byType.get(g.memoryType) || [];
    list.push(g);
    byType.set(g.memoryType, list);
  }

  const types = Array.from(byType.keys());
  const selected: MemoryGameMeta[] = [];

  for (let i = 0; i < Math.min(3, types.length); i++) {
    const typeKey = types[(seed + i) % types.length];
    const pool = byType.get(typeKey) || [];
    if (pool.length > 0) {
      selected.push(pool[(seed + i * 7) % pool.length]);
    }
  }

  // Top up if fewer than 3 distinct types are active
  for (const g of activeGames) {
    if (selected.length >= 3) break;
    if (!selected.some((s) => s.id === g.id)) {
      selected.push(g);
    }
  }

  const playedTodayIds = new Set(resultsToday.map((r) => r.gameId));
  const items: DailyMemoryPlanItem[] = selected.slice(0, 3).map((g) => ({
    gameId: g.id,
    title: g.title,
    emoji: g.emoji,
    memoryType: g.memoryType,
    memoryTypeLabel: g.memoryTypeLabel,
    completed: playedTodayIds.has(g.id),
  }));

  return {
    items,
    completedAll: items.length > 0 && items.every((i) => i.completed),
  };
}

export function computeMemoryTypeBreakdown(results: MemoryResultItem[]): MemoryTypeBreakdown[] {
  const types: MemoryType[] = ['visual', 'auditory', 'working', 'numbers', 'words'];
  return types.map((type) => {
    const subset = results.filter((r) => r.memoryType === type);
    const played = subset.length;
    const avgAccuracy = played
      ? Math.round(subset.reduce((s, r) => s + r.accuracy, 0) / played)
      : 0;
    const score = played
      ? Math.min(100, Math.round(avgAccuracy * (0.6 + 0.4 * Math.min(1, played / 5))))
      : 0;
    return {
      type,
      label: MEMORY_TYPE_LABELS[type],
      score,
      played,
      avgAccuracy,
    };
  });
}

export function nextAdaptiveDifficulty(
  recentForGame: MemoryResultItem[],
  current: MemoryDifficulty
): MemoryDifficulty {
  if (recentForGame.length < 2) return current;
  const lastTwo = recentForGame.slice(0, 2);
  if (lastTwo.every((r) => r.won && r.accuracy >= 85)) {
    if (current === 'easy') return 'medium';
    if (current === 'medium') return 'hard';
  }
  if (lastTwo.every((r) => !r.won || r.accuracy < 60)) {
    if (current === 'hard') return 'medium';
    if (current === 'medium') return 'easy';
  }
  return current;
}

export function computeMemoryAchievements(
  results: MemoryResultItem[],
  streak: number,
  memoryScore: number,
  completedLessonIds: string[]
): MemoryAchievement[] {
  const wins = results.filter((r) => r.won).length;
  const uniqueGames = new Set(results.map((r) => r.gameId)).size;
  const hasPerfect = results.some((r) => r.accuracy === 100 && r.won);

  return [
    {
      id: 'mem-first',
      title: 'Ilk mashq',
      description: 'Xotira portalida birinchi o‘yinni yakunlang',
      emoji: '🧠',
      unlocked: results.length >= 1,
    },
    {
      id: 'mem-perfect',
      title: '100% Diqqat',
      description: 'Istalgan xotira o‘yinida 100% aniqlik ko‘rsating',
      emoji: '🎯',
      unlocked: hasPerfect,
    },
    {
      id: 'mem-explorer',
      title: 'Har tomonlama',
      description: 'Kamida 5 xil xotira o‘yinini sinab ko‘ring',
      emoji: '🧩',
      unlocked: uniqueGames >= 5,
    },
    {
      id: 'mem-streak-3',
      title: '3 kunlik reja',
      description: 'Ketma-ket 3 kun kunlik xotira rejasini bajaring',
      emoji: '🔥',
      unlocked: streak >= 3,
    },
    {
      id: 'mem-scholar',
      title: 'Texnika ustasi',
      description: 'Kamida 3 ta xotira texnikasi darsini tugating',
      emoji: '📚',
      unlocked: completedLessonIds.length >= 3,
    },
    {
      id: 'mem-500',
      title: 'Kuchli xotira',
      description: 'Xotira ko‘rsatkichini 500 balldan oshiring',
      emoji: '🏆',
      unlocked: memoryScore >= 500 || wins >= 15,
    },
  ];
}

export function isDailyPlanDateConsecutive(prevDate: string | null, todayStr: string): boolean {
  if (!prevDate) return false;
  const prevMs = Date.parse(`${prevDate}T00:00:00Z`);
  const todayMs = Date.parse(`${todayStr}T00:00:00Z`);
  return Math.round((todayMs - prevMs) / 86400_000) === 1;
}

export function getAllMemoryGameIds(): MemoryGameId[] {
  return [
    'memory-match',
    'number-memory',
    'sequence-simon',
    'grid-pattern',
    'word-memory',
    'spot-change',
    'n-back',
    'flash-count',
    'auditory-memory',
    'memory-palace',
  ];
}
