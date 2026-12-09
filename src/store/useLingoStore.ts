import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  INITIAL_ACHIEVEMENTS,
  INITIAL_DAILY_CHALLENGES,
  INITIAL_GAME_HISTORY,
  INITIAL_GAME_STATS,
  INITIAL_LEADERBOARD,
  INITIAL_LESSONS,
  INITIAL_METRIC_HISTORY,
  INITIAL_NOTIFICATIONS,
  INITIAL_STATS,
  INITIAL_USER,
  INITIAL_WEEKLY_ACTIVITY,
} from '../data/mock';
import {
  INITIAL_MEMORY_GAMES,
  INITIAL_MEMORY_LESSONS,
} from '../data/memorySeed';
import {
  computeMemoryAchievements,
  computeMemoryScore,
  computeMemoryScoreGrowth,
  computeMemoryTypeBreakdown,
  getAllMemoryGameIds,
  getDailyMemoryPlan,
} from '../lib/memoryLogic';
import {
  calculateAccuracy,
  calculateLevel,
  calculateStreak,
  computeGameWin,
  getTodayDateString,
  getWeekdayIndexMonFirst,
} from '../lib/logic';
import {
  applyWinterAndEventXp,
  isDefaultWinterSeason,
  isNewYearCelebrationDay,
} from '../lib/winter';
import type {
  Achievement,
  DailyChallenge,
  Difficulty,
  GameHistoryItem,
  GameId,
  GameResultInput,
  GameStat,
  LeaderboardEntry,
  LessonItem,
  MetricHistoryPoint,
  MusicTrackMeta,
  NotificationItem,
  SnowIntensity,
  SoundAssetConfig,
  UserProfile,
  UserStats,
  WeeklyDay,
  WordProgress,
} from '../types';
import type {
  MemoryDifficulty,
  MemoryGameId,
  MemoryGameMeta,
  MemoryLesson,
  MemoryResultItem,
  MemoryStatsSummary,
} from '../types/memory';

export interface ServerMetaState {
  connected: boolean;
  token: string | null;
  userRank: number;
  xpToNextRank: number;
  weekEndsAt: string | null;
  winterBonusPct: number;
  eventMultiplier: number;
  maintenanceMode: boolean;
}

export interface LingoState {
  user: UserProfile;
  stats: UserStats;
  gameStats: Record<GameId, GameStat>;
  masteredWords: string[];
  wordProgress: Record<string, WordProgress>;
  bookmarkedWords: string[];
  history: GameHistoryItem[];
  dailyChallenges: DailyChallenge[];
  achievements: Achievement[];
  weeklyActivity: WeeklyDay[];
  leaderboard: LeaderboardEntry[];
  lessons: LessonItem[];
  notifications: NotificationItem[];
  metricHistory: MetricHistoryPoint[];
  activeLessonId: string;
  selectedDifficulty: Difficulty;
  muted: boolean;
  activeDates: string[];

  // Winter Mode & Music Slice
  winterModeManual: boolean | null;
  winterMode: boolean;
  snowEnabled: boolean;
  snowIntensity: SnowIntensity;
  snowBurstEnabled: boolean;
  musicEnabled: boolean;
  musicVolume: number;
  sfxEnabled: boolean;
  sfxVolume: number;
  currentTrack: string;
  musicPromptDismissed: boolean;
  localMusicTracks: MusicTrackMeta[];
  soundAssets: SoundAssetConfig[];
  gameImages: Partial<Record<GameId, string>>;
  memoryGames: MemoryGameMeta[];
  memoryLessons: MemoryLesson[];
  memoryResults: MemoryResultItem[];
  memoryStats: MemoryStatsSummary;
  serverMeta: ServerMetaState;

  finishGame: (result: GameResultInput) => {
    won: boolean;
    accuracy: number;
    isNewHighScore: boolean;
    leveledUp: boolean;
    previousLevel: string;
    newLevel: string;
    newlyMasteredCount: number;
    unlockedAchievements: Achievement[];
    finalXpEarned: number;
    winterBonusXp: number;
  };
  claimChallenge: (challengeId: string) => number;
  toggleBookmarkWord: (wordId: string) => void;
  setDailyGoalMinutes: (minutes: 10 | 20 | 30 | 45) => void;
  setSelectedDifficulty: (difficulty: Difficulty) => void;
  setActiveLessonId: (lessonId: string) => void;
  advanceLessonProgress: (lessonId: string, deltaPct?: number) => void;
  markNotificationsRead: () => void;
  toggleMuted: () => void;
  updateUserName: (name: string) => void;
  updateUserAvatar: (avatar: string) => void;
  spendCoins: (amount: number) => boolean;
  resetStats: () => void;

  // Winter & Audio actions
  setWinterMode: (enabled: boolean) => void;
  setSnowEnabled: (enabled: boolean) => void;
  setSnowIntensity: (intensity: SnowIntensity) => void;
  setSnowBurstEnabled: (enabled: boolean) => void;
  setMusicEnabled: (enabled: boolean) => void;
  setMusicVolume: (volume: number) => void;
  setSfxEnabled: (enabled: boolean) => void;
  setSfxVolume: (volume: number) => void;
  setCurrentTrack: (trackId: string) => void;
  dismissMusicPrompt: () => void;
  setLocalMusicTracks: (tracks: MusicTrackMeta[]) => void;
  setSoundAssets: (assets: SoundAssetConfig[]) => void;
  setGameImages: (images: Partial<Record<GameId, string>>) => void;

  // Backend Reconciliation
  applyServerAuth: (payload: {
    token: string;
    user: Partial<UserProfile>;
    stats?: Partial<UserStats>;
    leaderboard?: LeaderboardEntry[];
    userRank?: number;
    xpToNextRank?: number;
    winterBonusPct?: number;
    eventMultiplier?: number;
    winterModeOverride?: boolean | null;
  }) => void;
  setLeaderboardLive: (entries: LeaderboardEntry[], userRank?: number, xpToNextRank?: number) => void;
  applyServerGameSync: (payload: {
    user?: Partial<UserProfile>;
    stats?: Partial<UserStats>;
    leaderboard?: LeaderboardEntry[];
    userRank?: number;
    xpToNextRank?: number;
  }) => void;
  setMemoryOverview: (payload: {
    games?: MemoryGameMeta[];
    lessons?: MemoryLesson[];
    stats?: MemoryStatsSummary;
    recentResults?: MemoryResultItem[];
  }) => void;
  applyMemoryServerFinish: (payload: {
    result?: MemoryResultItem;
    stats?: MemoryStatsSummary;
    recentResults?: MemoryResultItem[];
    user?: Partial<UserProfile>;
  }) => void;
  recordMemoryLocalFallback: (result: MemoryResultItem) => void;
}

function buildDefaultMemoryStats(
  games: MemoryGameMeta[] = INITIAL_MEMORY_GAMES,
  results: MemoryResultItem[] = [],
  completedLessonIds: string[] = [],
  lessonScores: Record<string, number> = {}
): MemoryStatsSummary {
  const todayStr = getTodayDateString();
  const resultsToday = results.filter((r) => r.createdAt.slice(0, 10) === todayStr);
  const dailyPlan = getDailyMemoryPlan(todayStr, games, resultsToday);
  const personalRecords = {} as Record<
    MemoryGameId,
    { highScore: number; bestAccuracy: number; played: number }
  >;
  const adaptiveDifficulty = {} as Record<MemoryGameId, MemoryDifficulty>;
  for (const id of getAllMemoryGameIds()) {
    const subset = results.filter((r) => r.gameId === id);
    personalRecords[id] = {
      highScore: subset.reduce((m, r) => Math.max(m, r.score), 0),
      bestAccuracy: subset.reduce((m, r) => Math.max(m, r.accuracy), 0),
      played: subset.length,
    };
    adaptiveDifficulty[id] = 'medium';
  }
  const memoryScore = computeMemoryScore(results);
  const streak = dailyPlan.completedAll ? 1 : 0;
  return {
    memoryScore,
    weeklyGrowthPct: computeMemoryScoreGrowth(results),
    streak,
    bestStreak: streak,
    lastActiveDate: dailyPlan.completedAll ? todayStr : null,
    totalPlayed: results.length,
    totalWon: results.filter((r) => r.won).length,
    dailyGoalDone: dailyPlan.completedAll,
    dailyPlan: dailyPlan.items,
    typeBreakdown: computeMemoryTypeBreakdown(results),
    personalRecords,
    adaptiveDifficulty,
    completedLessonIds,
    lessonScores,
    achievements: computeMemoryAchievements(results, streak, memoryScore, completedLessonIds),
  };
}

function createZeroGameStats(): Record<GameId, GameStat> {
  return {
    'memory-match': { played: 0, won: 0, highScore: 0, bestTime: null, totalXp: 0, lastPlayed: null },
    'speed-quiz': { played: 0, won: 0, highScore: 0, bestTime: null, totalXp: 0, lastPlayed: null },
    'listening-dictation': { played: 0, won: 0, highScore: 0, bestTime: null, totalXp: 0, lastPlayed: null },
    'word-scramble': { played: 0, won: 0, highScore: 0, bestTime: null, totalXp: 0, lastPlayed: null },
    'sentence-builder': { played: 0, won: 0, highScore: 0, bestTime: null, totalXp: 0, lastPlayed: null },
    'pronunciation-coach': { played: 0, won: 0, highScore: 0, bestTime: null, totalXp: 0, lastPlayed: null },
    'true-false-blitz': { played: 0, won: 0, highScore: 0, bestTime: null, totalXp: 0, lastPlayed: null },
  };
}

function getDefaultActiveDates(): string[] {
  return [];
}

const defaultWinter = isDefaultWinterSeason();

export const useLingoStore = create<LingoState>()(
  persist(
    (set, get) => ({
      user: INITIAL_USER,
      stats: INITIAL_STATS,
      gameStats: INITIAL_GAME_STATS,
      masteredWords: [],
      wordProgress: {},
      bookmarkedWords: [],
      history: INITIAL_GAME_HISTORY,
      dailyChallenges: INITIAL_DAILY_CHALLENGES,
      achievements: INITIAL_ACHIEVEMENTS,
      weeklyActivity: INITIAL_WEEKLY_ACTIVITY,
      leaderboard: INITIAL_LEADERBOARD,
      lessons: INITIAL_LESSONS,
      notifications: INITIAL_NOTIFICATIONS,
      metricHistory: INITIAL_METRIC_HISTORY,
      activeLessonId: 'lesson-present-perfect',
      selectedDifficulty: 'medium',
      muted: false,
      activeDates: getDefaultActiveDates(),

      winterModeManual: null,
      winterMode: defaultWinter,
      snowEnabled: true,
      snowIntensity: 'medium',
      snowBurstEnabled: true,
      musicEnabled: false,
      musicVolume: 0.48,
      sfxEnabled: true,
      sfxVolume: 0.85,
      currentTrack: 'winter-night',
      musicPromptDismissed: false,
      localMusicTracks: [],
      soundAssets: [],
      gameImages: {},
      memoryGames: INITIAL_MEMORY_GAMES,
      memoryLessons: INITIAL_MEMORY_LESSONS,
      memoryResults: [],
      memoryStats: buildDefaultMemoryStats(INITIAL_MEMORY_GAMES, []),
      serverMeta: {
        connected: false,
        token: null,
        userRank: 1,
        xpToNextRank: 0,
        weekEndsAt: null,
        winterBonusPct: 10,
        eventMultiplier: 1,
        maintenanceMode: false,
      },

      finishGame: (result) => {
        const state = get();
        const todayStr = getTodayDateString();
        const nowIso = new Date().toISOString();

        const gameAccuracy = calculateAccuracy(result.correctCount, Math.max(1, result.totalCount));
        const won = computeGameWin(gameAccuracy, result.heartsLeft);

        const newYearEventMult = isNewYearCelebrationDay() ? 2 : 1;
        const effectiveEventMult = Math.max(state.serverMeta.eventMultiplier, newYearEventMult);
        const xpBreakdown = applyWinterAndEventXp(result.xpEarned, {
          winterMode: state.winterMode,
          winterBonusPct: state.serverMeta.winterBonusPct,
          eventMultiplier: effectiveEventMult,
        });
        const finalXpEarned = xpBreakdown.totalXp;

        const prevLevelInfo = calculateLevel(state.user.xp);
        const newTotalXp = state.user.xp + finalXpEarned;
        const newLevelInfo = calculateLevel(newTotalXp);
        const leveledUp = newLevelInfo.level !== prevLevelInfo.level;

        const streakResult = calculateStreak(state.user.lastPlayDate, state.user.streak, todayStr);
        const addedMinutes = Math.max(1, Math.round(result.durationSec / 60));

        const nextWordProgress: Record<string, WordProgress> = { ...state.wordProgress };
        const nextMasteredSet = new Set(state.masteredWords);
        let newlyMasteredCount = 0;
        let wordsLearnedThisGame = 0;

        for (const outcome of result.wordOutcomes) {
          const prev = nextWordProgress[outcome.wordId] ?? {
            correctCount: 0,
            wrongCount: 0,
            lastSeen: nowIso,
          };
          const updated: WordProgress = {
            correctCount: prev.correctCount + (outcome.correct ? 1 : 0),
            wrongCount: prev.wrongCount + (outcome.correct ? 0 : 1),
            lastSeen: nowIso,
          };
          nextWordProgress[outcome.wordId] = updated;
          if (outcome.correct) {
            wordsLearnedThisGame += 1;
          }
          if (updated.correctCount >= 3 && !nextMasteredSet.has(outcome.wordId)) {
            nextMasteredSet.add(outcome.wordId);
            newlyMasteredCount += 1;
          }
        }

        const nextMasteredArr = Array.from(nextMasteredSet);
        const totalCorrect = state.stats.correctAnswers + result.correctCount;
        const totalAns = state.stats.totalAnswers + result.totalCount;
        const nextAccuracy = calculateAccuracy(totalCorrect, totalAns);
        const nextGamesPlayed = state.stats.gamesPlayed + 1;
        const nextGamesWon = state.stats.gamesWon + (won ? 1 : 0);
        const nextWordsMastered = Math.max(
          state.stats.wordsMastered + newlyMasteredCount,
          nextMasteredArr.length
        );

        const prevGameStat = state.gameStats[result.gameId];
        const isNewHighScore = result.score > prevGameStat.highScore;
        const nextBestTime =
          won && (prevGameStat.bestTime === null || result.durationSec < prevGameStat.bestTime)
            ? result.durationSec
            : prevGameStat.bestTime;

        const nextGameStats: Record<GameId, GameStat> = {
          ...state.gameStats,
          [result.gameId]: {
            played: prevGameStat.played + 1,
            won: prevGameStat.won + (won ? 1 : 0),
            highScore: Math.max(prevGameStat.highScore, result.score),
            bestTime: nextBestTime,
            totalXp: prevGameStat.totalXp + finalXpEarned,
            lastPlayed: nowIso,
          },
        };

        const historyEntry: GameHistoryItem = {
          id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          gameId: result.gameId,
          score: result.score,
          xp: finalXpEarned,
          winterBonusXp: xpBreakdown.winterBonusXp,
          accuracy: gameAccuracy,
          duration: result.durationSec,
          won,
          difficulty: result.difficulty,
          date: nowIso,
        };
        const nextHistory = [historyEntry, ...state.history].slice(0, 50);

        const nextChallenges = state.dailyChallenges.map((ch) => {
          if (ch.type === 'play_game') {
            return { ...ch, progress: Math.min(ch.target, ch.progress + 1) };
          }
          if (ch.type === 'learn_words') {
            return { ...ch, progress: Math.min(ch.target, ch.progress + wordsLearnedThisGame) };
          }
          if (ch.type === 'pronunciation' && result.isPronunciationGame) {
            return { ...ch, progress: Math.min(ch.target, ch.progress + 1) };
          }
          return ch;
        });

        const dayIdx = getWeekdayIndexMonFirst();
        const nextWeeklyActivity = state.weeklyActivity.map((d) =>
          d.dayIndex === dayIdx ? { ...d, minutes: d.minutes + addedMinutes } : d
        );

        const nextLeaderboard = state.leaderboard
          .map((entry) =>
            entry.isUser
              ? {
                  ...entry,
                  name: state.user.name,
                  weeklyXp: entry.weeklyXp + finalXpEarned,
                  level: newLevelInfo.level,
                }
              : entry
          )
          .sort((a, b) => b.weeklyXp - a.weeklyXp);

        const unlockedAchievements: Achievement[] = [];
        const nextAchievements = state.achievements.map((ach) => {
          if (ach.unlocked) return ach;
          let shouldUnlock = false;
          if (ach.id === 'ach-first-win' && nextGamesWon >= 1) shouldUnlock = true;
          if (ach.id === 'ach-10-games' && nextGamesPlayed >= 10) shouldUnlock = true;
          if (ach.id === 'ach-7-streak' && streakResult.streak >= 7) shouldUnlock = true;
          if (ach.id === 'ach-100-words' && nextWordsMastered >= 100) shouldUnlock = true;
          if (ach.id === 'ach-perfect' && gameAccuracy === 100) shouldUnlock = true;
          if (ach.id === 'ach-lightning' && result.gameId === 'speed-quiz' && result.score >= 1200) shouldUnlock = true;
          if (ach.id === 'ach-speaker' && nextGameStats['pronunciation-coach'].won >= 3) shouldUnlock = true;
          if (ach.id === 'ach-master' && (newLevelInfo.level === 'C1' || newLevelInfo.level === 'C2')) shouldUnlock = true;

          if (shouldUnlock) {
            const updated = { ...ach, unlocked: true, unlockedAt: nowIso };
            unlockedAchievements.push(updated);
            return updated;
          }
          return ach;
        });

        const nextMetricHistory = [...state.metricHistory];
        if (nextMetricHistory.length > 0) {
          const last = nextMetricHistory[nextMetricHistory.length - 1];
          nextMetricHistory[nextMetricHistory.length - 1] = {
            ...last,
            xp: last.xp + finalXpEarned,
            words: last.words + newlyMasteredCount,
            accuracy: nextAccuracy,
          };
        }

        const nextActiveDates = state.activeDates.includes(todayStr)
          ? state.activeDates
          : [todayStr, ...state.activeDates].slice(0, 30);

        set({
          user: {
            ...state.user,
            xp: newTotalXp,
            level: newLevelInfo.level,
            streak: streakResult.streak,
            lastPlayDate: streakResult.updatedLastPlayDate,
            coins: state.user.coins + result.coinsEarned,
            todayMinutes: state.user.todayMinutes + addedMinutes,
          },
          stats: {
            ...state.stats,
            totalXp: newTotalXp,
            wordsMastered: nextWordsMastered,
            gamesPlayed: nextGamesPlayed,
            gamesWon: nextGamesWon,
            correctAnswers: totalCorrect,
            totalAnswers: totalAns,
            accuracy: nextAccuracy,
            bestStreak: Math.max(state.stats.bestStreak, streakResult.streak),
          },
          gameStats: nextGameStats,
          masteredWords: nextMasteredArr,
          wordProgress: nextWordProgress,
          history: nextHistory,
          dailyChallenges: nextChallenges,
          achievements: nextAchievements,
          weeklyActivity: nextWeeklyActivity,
          leaderboard: nextLeaderboard,
          metricHistory: nextMetricHistory,
          activeDates: nextActiveDates,
        });

        return {
          won,
          accuracy: gameAccuracy,
          isNewHighScore,
          leveledUp,
          previousLevel: prevLevelInfo.level,
          newLevel: newLevelInfo.level,
          newlyMasteredCount,
          unlockedAchievements,
          finalXpEarned,
          winterBonusXp: xpBreakdown.winterBonusXp,
        };
      },

      claimChallenge: (challengeId) => {
        const state = get();
        const target = state.dailyChallenges.find((c) => c.id === challengeId);
        if (!target || target.claimed || target.progress < target.target) {
          return 0;
        }
        const reward = applyWinterAndEventXp(target.xpReward, {
          winterMode: state.winterMode,
          winterBonusPct: state.serverMeta.winterBonusPct,
          eventMultiplier: state.serverMeta.eventMultiplier,
        }).totalXp;

        const newXp = state.user.xp + reward;
        const levelInfo = calculateLevel(newXp);
        set({
          user: {
            ...state.user,
            xp: newXp,
            level: levelInfo.level,
            coins: state.user.coins + 10,
          },
          stats: {
            ...state.stats,
            totalXp: newXp,
          },
          dailyChallenges: state.dailyChallenges.map((c) =>
            c.id === challengeId ? { ...c, claimed: true } : c
          ),
          leaderboard: state.leaderboard
            .map((entry) =>
              entry.isUser ? { ...entry, weeklyXp: entry.weeklyXp + reward, level: levelInfo.level } : entry
            )
            .sort((a, b) => b.weeklyXp - a.weeklyXp),
        });
        return reward;
      },

      toggleBookmarkWord: (wordId) => {
        const state = get();
        const exists = state.bookmarkedWords.includes(wordId);
        set({
          bookmarkedWords: exists
            ? state.bookmarkedWords.filter((id) => id !== wordId)
            : [...state.bookmarkedWords, wordId],
        });
      },

      setDailyGoalMinutes: (minutes) => {
        set((state) => ({
          user: { ...state.user, dailyGoalMinutes: minutes },
        }));
      },

      setSelectedDifficulty: (difficulty) => set({ selectedDifficulty: difficulty }),
      setActiveLessonId: (lessonId) => set({ activeLessonId: lessonId }),

      advanceLessonProgress: (lessonId, deltaPct = 20) => {
        const state = get();
        let completedIncrement = 0;
        let xpGain = 25;
        const nextLessons = state.lessons.map((l) => {
          if (l.id !== lessonId) return l;
          const prev = l.progress;
          const next = Math.min(100, prev + deltaPct);
          if (prev < 100 && next === 100) {
            completedIncrement = 1;
            xpGain = 60;
          }
          return { ...l, progress: next };
        });

        const boostedXp = applyWinterAndEventXp(xpGain, {
          winterMode: state.winterMode,
          winterBonusPct: state.serverMeta.winterBonusPct,
          eventMultiplier: state.serverMeta.eventMultiplier,
        }).totalXp;

        const nextXp = state.user.xp + boostedXp;
        const levelInfo = calculateLevel(nextXp);
        const dayIdx = getWeekdayIndexMonFirst();

        set({
          lessons: nextLessons,
          activeLessonId: lessonId,
          user: {
            ...state.user,
            xp: nextXp,
            level: levelInfo.level,
            todayMinutes: state.user.todayMinutes + 3,
          },
          stats: {
            ...state.stats,
            totalXp: nextXp,
            lessonsCompleted: state.stats.lessonsCompleted + completedIncrement,
          },
          weeklyActivity: state.weeklyActivity.map((d) =>
            d.dayIndex === dayIdx ? { ...d, minutes: d.minutes + 3 } : d
          ),
          leaderboard: state.leaderboard
            .map((e) => (e.isUser ? { ...e, weeklyXp: e.weeklyXp + boostedXp, level: levelInfo.level } : e))
            .sort((a, b) => b.weeklyXp - a.weeklyXp),
        });
      },

      markNotificationsRead: () => {
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
        }));
      },

      toggleMuted: () =>
        set((state) => {
          const nextMuted = !state.muted;
          return {
            muted: nextMuted,
            sfxEnabled: !nextMuted,
          };
        }),

      updateUserName: (name) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const token = get().serverMeta.token;
        set((state) => ({
          user: { ...state.user, name: trimmed },
          leaderboard: state.leaderboard.map((e) => (e.isUser ? { ...e, name: trimmed } : e)),
        }));
        if (token) {
          fetch('/api/auth/profile', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ name: trimmed }),
          }).catch(() => {});
        }
      },

      updateUserAvatar: (avatar) => {
        if (!avatar) return;
        set((state) => ({
          user: { ...state.user, avatar },
          leaderboard: state.leaderboard.map((e) => (e.isUser ? { ...e, avatar } : e)),
        }));
      },

      spendCoins: (amount) => {
        const state = get();
        if (state.user.coins < amount) return false;
        set({
          user: { ...state.user, coins: state.user.coins - amount },
        });
        return true;
      },

      resetStats: () => {
        const state = get();
        const today = getTodayDateString();
        set({
          user: {
            ...state.user,
            xp: 0,
            level: 'A1',
            streak: 0,
            lastPlayDate: today,
            coins: 0,
            todayMinutes: 0,
          },
          stats: {
            totalXp: 0,
            wordsMastered: 0,
            lessonsCompleted: 0,
            gamesPlayed: 0,
            gamesWon: 0,
            correctAnswers: 0,
            totalAnswers: 0,
            accuracy: 0,
            bestStreak: 0,
          },
          gameStats: createZeroGameStats(),
          masteredWords: [],
          wordProgress: {},
          bookmarkedWords: [],
          history: [],
          dailyChallenges: INITIAL_DAILY_CHALLENGES.map((c) => ({ ...c, progress: 0, claimed: false })),
          achievements: INITIAL_ACHIEVEMENTS.map((a) => ({ ...a, unlocked: false, unlockedAt: null })),
          weeklyActivity: INITIAL_WEEKLY_ACTIVITY.map((d) => ({ ...d, minutes: 0 })),
          leaderboard: [
            { id: state.user.id || 'u-self', name: state.user.name, avatar: state.user.avatar, weeklyXp: 0, level: 'A1' as const, isUser: true },
          ],
          lessons: INITIAL_LESSONS.map((l) => ({ ...l, progress: 0 })),
          notifications: [],
          metricHistory: INITIAL_METRIC_HISTORY,
          activeDates: [],
        });
      },

      setWinterMode: (enabled) => set({ winterModeManual: enabled, winterMode: enabled }),
      setSnowEnabled: (enabled) => set({ snowEnabled: enabled }),
      setSnowIntensity: (intensity) => set({ snowIntensity: intensity }),
      setSnowBurstEnabled: (enabled) => set({ snowBurstEnabled: enabled }),
      setMusicEnabled: (enabled) => set({ musicEnabled: enabled }),
      setMusicVolume: (volume) => set({ musicVolume: Math.max(0, Math.min(1, volume)) }),
      setSfxEnabled: (enabled) => set({ sfxEnabled: enabled, muted: !enabled }),
      setSfxVolume: (volume) => set({ sfxVolume: Math.max(0, Math.min(1, volume)) }),
      setCurrentTrack: (trackId) => set({ currentTrack: trackId }),
      dismissMusicPrompt: () => set({ musicPromptDismissed: true }),
      setLocalMusicTracks: (tracks) => set({ localMusicTracks: tracks }),
      setSoundAssets: (assets) => set({ soundAssets: assets }),
      setGameImages: (images) => set({ gameImages: images }),

      applyServerAuth: (payload) =>
        set((state) => {
          const nextWinter =
            state.winterModeManual !== null
              ? state.winterModeManual
              : typeof payload.winterModeOverride === 'boolean'
              ? payload.winterModeOverride
              : state.winterMode;
          return {
            user: {
              ...state.user,
              ...payload.user,
            },
            stats: payload.stats ? { ...state.stats, ...payload.stats } : state.stats,
            leaderboard: payload.leaderboard ?? state.leaderboard,
            winterMode: nextWinter,
            serverMeta: {
              ...state.serverMeta,
              connected: true,
              token: payload.token,
              userRank: payload.userRank ?? state.serverMeta.userRank,
              xpToNextRank: payload.xpToNextRank ?? state.serverMeta.xpToNextRank,
              winterBonusPct: payload.winterBonusPct ?? state.serverMeta.winterBonusPct,
              eventMultiplier: payload.eventMultiplier ?? state.serverMeta.eventMultiplier,
            },
          };
        }),

      setLeaderboardLive: (entries, userRank, xpToNextRank) =>
        set((state) => ({
          leaderboard: entries,
          serverMeta: {
            ...state.serverMeta,
            userRank: userRank ?? state.serverMeta.userRank,
            xpToNextRank: xpToNextRank ?? state.serverMeta.xpToNextRank,
          },
        })),

      applyServerGameSync: (payload) =>
        set((state) => ({
          user: payload.user ? { ...state.user, ...payload.user } : state.user,
          stats: payload.stats ? { ...state.stats, ...payload.stats } : state.stats,
          leaderboard: payload.leaderboard ?? state.leaderboard,
          serverMeta: {
            ...state.serverMeta,
            userRank: payload.userRank ?? state.serverMeta.userRank,
            xpToNextRank: payload.xpToNextRank ?? state.serverMeta.xpToNextRank,
          },
        })),

      setMemoryOverview: (payload) =>
        set((state) => ({
          memoryGames: payload.games ?? state.memoryGames,
          memoryLessons: payload.lessons ?? state.memoryLessons,
          memoryStats: payload.stats ?? state.memoryStats,
          memoryResults: payload.recentResults ?? state.memoryResults,
        })),

      applyMemoryServerFinish: (payload) =>
        set((state) => ({
          memoryStats: payload.stats ?? state.memoryStats,
          memoryResults: payload.recentResults ?? state.memoryResults,
          user: payload.user ? { ...state.user, ...payload.user } : state.user,
        })),

      recordMemoryLocalFallback: (result) =>
        set((state) => {
          const nextResults = [result, ...state.memoryResults].slice(0, 30);
          const nextStats = buildDefaultMemoryStats(
            state.memoryGames,
            nextResults,
            state.memoryStats.completedLessonIds,
            state.memoryStats.lessonScores
          );
          return {
            memoryResults: nextResults,
            memoryStats: nextStats,
          };
        }),
    }),
    {
      name: 'lingo-store',
      version: 2,
      migrate: (persisted, version) => {
        if (version < 2) {
          return {} as LingoState;
        }
        return persisted as LingoState;
      },
      partialize: (state) => {
        const { serverMeta, ...rest } = state;
        // Keep session token out of localStorage; only cache non-sensitive state
        return {
          ...rest,
          serverMeta: {
            ...serverMeta,
            token: null,
            connected: false,
          },
        };
      },
    }
  )
);
