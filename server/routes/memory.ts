import { Router } from 'express';
import { z } from 'zod';
import { serverConfig } from '../config.ts';
import { db, type DbMemoryUserStat } from '../db.ts';
import { createRateLimiter, signJwt, verifyJwt } from '../security.ts';
import { realtimeHub } from '../ws.ts';
import { calculateLevel, getTodayDateString } from '../../src/lib/logic.ts';
import {
  computeMemoryAchievements,
  computeMemoryScore,
  computeMemoryScoreGrowth,
  computeMemoryTypeBreakdown,
  evaluateMemoryFinish,
  getAllMemoryGameIds,
  getDailyMemoryPlan,
  isDailyPlanDateConsecutive,
  nextAdaptiveDifficulty,
} from '../../src/lib/memoryLogic.ts';
import type {
  MemoryDifficulty,
  MemoryGameId,
  MemoryResultItem,
  MemoryStatsSummary,
} from '../../src/types/memory.ts';
import { extractBearerToken, requireUserAuth, type AuthedRequest } from './middleware.ts';

const memoryRouter = Router();
const finishLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 30 });

const MemoryGameIdSchema = z.enum([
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
]);

const MemoryDifficultySchema = z.enum(['easy', 'medium', 'hard']);

function getOrCreateUserStat(userId: string): DbMemoryUserStat {
  const state = db.getState();
  let stat = state.memoryStats.find((s) => s.userId === userId);
  if (!stat) {
    const adaptiveDifficulty = {} as Record<MemoryGameId, MemoryDifficulty>;
    for (const id of getAllMemoryGameIds()) {
      adaptiveDifficulty[id] = 'medium';
    }
    stat = {
      userId,
      streak: 0,
      bestStreak: 0,
      lastActiveDate: null,
      completedLessonIds: [],
      lessonScores: {},
      adaptiveDifficulty,
      updatedAt: new Date().toISOString(),
    };
    state.memoryStats.push(stat);
  }
  return stat;
}

export function buildMemorySummaryForUser(userId: string | null): {
  stats: MemoryStatsSummary;
  recentResults: MemoryResultItem[];
} {
  const state = db.getState();
  const todayStr = getTodayDateString();
  const userResults = userId
    ? state.memoryResults
        .filter((r) => r.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];
  const resultsToday = userResults.filter((r) => r.createdAt.slice(0, 10) === todayStr);

  const userStat = userId ? getOrCreateUserStat(userId) : null;
  const memoryScore = computeMemoryScore(userResults);
  const weeklyGrowthPct = computeMemoryScoreGrowth(userResults);
  const dailyPlan = getDailyMemoryPlan(todayStr, state.memoryGames, resultsToday);
  const typeBreakdown = computeMemoryTypeBreakdown(userResults);

  const personalRecords = {} as Record<
    MemoryGameId,
    { highScore: number; bestAccuracy: number; played: number }
  >;
  const adaptiveDifficulty = {} as Record<MemoryGameId, MemoryDifficulty>;
  for (const id of getAllMemoryGameIds()) {
    const subset = userResults.filter((r) => r.gameId === id);
    personalRecords[id] = {
      highScore: subset.reduce((m, r) => Math.max(m, r.score), 0),
      bestAccuracy: subset.reduce((m, r) => Math.max(m, r.accuracy), 0),
      played: subset.length,
    };
    adaptiveDifficulty[id] = userStat?.adaptiveDifficulty?.[id] || 'medium';
  }

  const completedLessonIds = userStat?.completedLessonIds || [];
  const streak = userStat?.streak || 0;
  const bestStreak = userStat?.bestStreak || 0;

  return {
    stats: {
      memoryScore,
      weeklyGrowthPct,
      streak,
      bestStreak,
      lastActiveDate: userStat?.lastActiveDate || null,
      totalPlayed: userResults.length,
      totalWon: userResults.filter((r) => r.won).length,
      dailyGoalDone: dailyPlan.completedAll,
      dailyPlan: dailyPlan.items,
      typeBreakdown,
      personalRecords,
      adaptiveDifficulty,
      completedLessonIds,
      lessonScores: userStat?.lessonScores || {},
      achievements: computeMemoryAchievements(
        userResults,
        streak,
        memoryScore,
        completedLessonIds
      ),
    },
    recentResults: userResults.slice(0, 30),
  };
}

memoryRouter.get('/overview', (req, res) => {
  const token = extractBearerToken(req);
  let userId: string | null = null;
  if (token) {
    const claims = verifyJwt(token, serverConfig.jwtSecret);
    if (claims && (claims.kind === 'user' || claims.kind === 'admin')) {
      userId = claims.sub;
    }
  }

  const state = db.getState();
  const games = [...state.memoryGames].sort((a, b) => a.sortOrder - b.sortOrder);
  const lessons = state.memoryLessons
    .filter((l) => l.published)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const { stats, recentResults } = buildMemorySummaryForUser(userId);
  res.json({
    games,
    lessons,
    stats,
    recentResults,
  });
});

memoryRouter.post('/start', requireUserAuth, finishLimiter, (req: AuthedRequest, res) => {
  const schema = z.object({
    gameId: MemoryGameIdSchema,
    difficulty: MemoryDifficultySchema,
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Noto'g'ri o'yin parametrlari" });
    return;
  }

  const state = db.getState();
  const game = state.memoryGames.find((g) => g.id === parsed.data.gameId);
  if (!game || !game.active) {
    res.status(404).json({ error: "Ushbu o'yin hozircha faol emas" });
    return;
  }

  const sessionId = `ms-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  state.memorySessions.push({
    id: sessionId,
    userId: req.auth!.sub,
    gameId: parsed.data.gameId,
    difficulty: parsed.data.difficulty,
    startedAt: Date.now(),
    used: false,
  });
  if (state.memorySessions.length > 500) {
    state.memorySessions = state.memorySessions.slice(-500);
  }
  db.save();

  const sessionToken = signJwt(
    { sub: sessionId, kind: 'user', name: req.auth!.sub },
    serverConfig.jwtSecret,
    60 * 60
  );
  res.json({ sessionId, sessionToken });
});

memoryRouter.post('/finish', requireUserAuth, finishLimiter, (req: AuthedRequest, res) => {
  const schema = z.object({
    sessionToken: z.string().min(10).optional(),
    gameId: MemoryGameIdSchema,
    difficulty: MemoryDifficultySchema,
    correctCount: z.number().int().min(0).max(250),
    totalCount: z.number().int().min(1).max(250),
    heartsLeft: z.number().int().min(0).max(5),
    durationSec: z.number().int().min(1).max(3600),
    stageReached: z.number().int().min(0).max(100).default(1),
    avgReactionMs: z.number().int().min(50).max(30000).optional(),
    score: z.number().int().min(0).max(50000).optional(),
    idempotencyKey: z.string().min(4).max(120),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Xotira natijasi formati noto'g'ri" });
    return;
  }

  const data = parsed.data;
  const state = db.getState();
  const user = state.users.find((u) => u.id === req.auth!.sub);
  if (!user || user.isBanned) {
    res.status(403).json({ error: 'Ruxsat rad etildi' });
    return;
  }

  // Idempotency guard against duplicate submissions
  const existing = state.memoryResults.find(
    (r) => r.userId === user.id && r.idempotencyKey === data.idempotencyKey
  );
  if (existing) {
    const summary = buildMemorySummaryForUser(user.id);
    res.json({ duplicate: true, result: existing, ...summary });
    return;
  }

  if (data.sessionToken) {
    const claims = verifyJwt(data.sessionToken, serverConfig.jwtSecret);
    if (!claims || claims.name !== user.id) {
      res.status(400).json({ error: "O'yin sessiyasi yaroqsiz" });
      return;
    }
    const sess = state.memorySessions.find(
      (s) => s.id === claims.sub && s.userId === user.id
    );
    if (!sess || sess.used) {
      res.status(409).json({ error: 'Ushbu sessiya allaqachon yuborilgan' });
      return;
    }
    sess.used = true;
  }

  const gameMeta = state.memoryGames.find((g) => g.id === data.gameId);
  if (!gameMeta) {
    res.status(404).json({ error: "O'yin topilmadi" });
    return;
  }

  const evaluated = evaluateMemoryFinish({
    difficulty: data.difficulty,
    correctCount: data.correctCount,
    totalCount: data.totalCount,
    heartsLeft: data.heartsLeft,
    durationSec: data.durationSec,
    stageReached: data.stageReached,
    rawScore: data.score,
  });

  const nowIso = new Date().toISOString();
  const todayStr = getTodayDateString();

  const record = {
    id: `mres-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId: user.id,
    userName: user.name,
    gameId: data.gameId,
    difficulty: data.difficulty,
    memoryType: gameMeta.memoryType,
    score: evaluated.score,
    accuracy: evaluated.accuracy,
    durationSec: data.durationSec,
    heartsLeft: data.heartsLeft,
    stageReached: data.stageReached,
    avgReactionMs: data.avgReactionMs,
    won: evaluated.won,
    stars: evaluated.stars,
    xpEarned: evaluated.xpEarned,
    idempotencyKey: data.idempotencyKey,
    createdAt: nowIso,
  };

  state.memoryResults.unshift(record);
  state.memoryResults = state.memoryResults.slice(0, 2000);

  // Update user's global XP/coins & activity safely
  user.xp += evaluated.xpEarned;
  user.level = calculateLevel(user.xp).level;
  user.coins += evaluated.coinsEarned;
  user.todayMinutes += Math.max(1, Math.round(data.durationSec / 60));
  user.lastActiveAt = nowIso;

  // Update user's memory streak & adaptive difficulty
  const stat = getOrCreateUserStat(user.id);
  const gameResultsForThisGame = state.memoryResults.filter(
    (r) => r.userId === user.id && r.gameId === data.gameId
  );
  stat.adaptiveDifficulty[data.gameId] = nextAdaptiveDifficulty(
    gameResultsForThisGame,
    data.difficulty
  );

  const resultsToday = state.memoryResults.filter(
    (r) => r.userId === user.id && r.createdAt.slice(0, 10) === todayStr
  );
  const planCheck = getDailyMemoryPlan(todayStr, state.memoryGames, resultsToday);
  if (planCheck.completedAll && stat.lastActiveDate !== todayStr) {
    stat.streak = isDailyPlanDateConsecutive(stat.lastActiveDate, todayStr)
      ? stat.streak + 1
      : 1;
    stat.bestStreak = Math.max(stat.bestStreak, stat.streak);
    stat.lastActiveDate = todayStr;
  } else if (!stat.lastActiveDate && evaluated.won) {
    // Track initial activity day without fabricating streak > 1 until daily goal done
    stat.lastActiveDate = stat.lastActiveDate || null;
  }
  stat.updatedAt = nowIso;

  db.save();

  const summary = buildMemorySummaryForUser(user.id);
  realtimeHub.broadcast({ type: 'memory:activity', gameId: data.gameId });

  res.json({
    result: record,
    ...summary,
    user: {
      xp: user.xp,
      level: user.level,
      coins: user.coins,
      todayMinutes: user.todayMinutes,
    },
  });
});

memoryRouter.post(
  '/lessons/:id/complete',
  requireUserAuth,
  finishLimiter,
  (req: AuthedRequest, res) => {
    const schema = z.object({
      answers: z.array(z.number().int().min(0).max(10)).min(1).max(10),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Javoblar formati noto‘g‘ri' });
      return;
    }

    const state = db.getState();
    const lesson = state.memoryLessons.find(
      (l) => l.id === req.params.id && l.published
    );
    if (!lesson) {
      res.status(404).json({ error: 'Dars topilmadi' });
      return;
    }

    const user = state.users.find((u) => u.id === req.auth!.sub);
    if (!user || user.isBanned) {
      res.status(403).json({ error: 'Ruxsat rad etildi' });
      return;
    }

    let correctCount = 0;
    const totalCount = Math.max(1, lesson.quiz.length);
    lesson.quiz.forEach((q, idx) => {
      if (parsed.data.answers[idx] === q.correctIndex) {
        correctCount += 1;
      }
    });
    const scorePct = Math.round((correctCount / totalCount) * 100);
    const passed = correctCount >= Math.ceil(totalCount * 0.66);

    const stat = getOrCreateUserStat(user.id);
    const prevBest = stat.lessonScores[lesson.id] || 0;
    stat.lessonScores[lesson.id] = Math.max(prevBest, scorePct);
    let xpAwarded = 0;
    if (passed && !stat.completedLessonIds.includes(lesson.id)) {
      stat.completedLessonIds.push(lesson.id);
      xpAwarded = 35;
      user.xp += xpAwarded;
      user.level = calculateLevel(user.xp).level;
      user.coins += 5;
    }
    stat.updatedAt = new Date().toISOString();
    db.save();

    const summary = buildMemorySummaryForUser(user.id);
    res.json({
      passed,
      correctCount,
      totalCount,
      scorePct,
      xpAwarded,
      ...summary,
      user: { xp: user.xp, level: user.level, coins: user.coins },
    });
  }
);

export default memoryRouter;
