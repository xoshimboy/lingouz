import { Router } from 'express';
import { z } from 'zod';
import { serverConfig } from '../config.ts';
import { computeLeaderboardRanks, db } from '../db.ts';
import { signJwt, verifyJwt } from '../security.ts';
import { realtimeHub } from '../ws.ts';
import {
  calculateAccuracy,
  calculateLevel,
  calculateStreak,
  computeGameWin,
  getDifficultyConfig,
  getTodayDateString,
} from '../../src/lib/logic.ts';
import {
  applyWinterAndEventXp,
  getTashkentWeekInfo,
  isDefaultWinterSeason,
  isNewYearCelebrationDay,
} from '../../src/lib/winter.ts';
import { requireUserAuth, type AuthedRequest } from './middleware.ts';

const gamesRouter = Router();

const GameIdSchema = z.enum([
  'memory-match',
  'speed-quiz',
  'listening-dictation',
  'word-scramble',
  'sentence-builder',
  'pronunciation-coach',
  'true-false-blitz',
]);

const DifficultySchema = z.enum(['easy', 'medium', 'hard']);

const StartSchema = z.object({
  gameId: GameIdSchema,
  difficulty: DifficultySchema,
  isDailyBonus: z.boolean().default(false),
});

const FinishSchema = z.object({
  sessionToken: z.string().min(10),
  gameId: GameIdSchema,
  difficulty: DifficultySchema,
  isDailyBonus: z.boolean().default(false),
  score: z.number().int().min(0).max(50000),
  correctCount: z.number().int().min(0).max(200),
  totalCount: z.number().int().min(1).max(200),
  heartsLeft: z.number().int().min(0).max(10),
  durationSec: z.number().int().min(2).max(3600),
  wordOutcomes: z
    .array(z.object({ wordId: z.string().max(40), correct: z.boolean() }))
    .max(200)
    .default([]),
  idempotencyKey: z.string().min(4).max(100),
});

gamesRouter.get('/images', (_req, res) => {
  res.json({ gameImages: db.getState().gameImages || {} });
});

gamesRouter.post('/start', requireUserAuth, (req: AuthedRequest, res) => {
  const parsed = StartSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Noto'g'ri o'yin parametrlari" });
    return;
  }

  const state = db.getState();
  const userId = req.auth!.sub;
  const sessionId = `gs-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  state.gameSessions.push({
    id: sessionId,
    userId,
    gameId: parsed.data.gameId,
    difficulty: parsed.data.difficulty,
    isDailyBonus: parsed.data.isDailyBonus,
    startedAt: Date.now(),
    used: false,
  });
  // Keep latest 500 sessions
  if (state.gameSessions.length > 500) {
    state.gameSessions = state.gameSessions.slice(-500);
  }
  db.save();

  const sessionToken = signJwt(
    { sub: sessionId, kind: 'user', name: userId },
    serverConfig.jwtSecret,
    60 * 60
  );

  res.json({ sessionId, sessionToken });
});

gamesRouter.post('/finish', requireUserAuth, (req: AuthedRequest, res) => {
  const parsed = FinishSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "O'yin natijasi formati noto'g'ri" });
    return;
  }

  const data = parsed.data;
  const state = db.getState();
  const user = state.users.find((u) => u.id === req.auth!.sub);
  if (!user || user.isBanned) {
    res.status(403).json({ error: 'Ruxsat rad etildi' });
    return;
  }

  // Idempotency guard
  const existingRun = state.gameResults.find(
    (r) => r.idempotencyKey === data.idempotencyKey && r.userId === user.id
  );
  if (existingRun) {
    const weekKey = getTashkentWeekInfo().weekStartKey;
    const lb = computeLeaderboardRanks(
      state.weeklyScores,
      state.users,
      weekKey,
      user.id,
      50
    );
    res.json({
      duplicate: true,
      result: existingRun,
      leaderboard: lb.entries,
      userRank: lb.userRank,
      xpToNextRank: lb.xpToNextRank,
    });
    return;
  }

  // Verify session token belongs to this user and was not already submitted
  const sessionClaims = verifyJwt(data.sessionToken, serverConfig.jwtSecret);
  if (!sessionClaims || sessionClaims.name !== user.id) {
    res.status(400).json({ error: "O'yin sessiyasi yaroqsiz" });
    return;
  }
  const session = state.gameSessions.find(
    (s) => s.id === sessionClaims.sub && s.userId === user.id
  );
  if (!session || session.used) {
    res.status(409).json({ error: "Ushbu o'yin sessiyasi allaqachon yakunlangan" });
    return;
  }
  if (data.correctCount > data.totalCount) {
    res.status(400).json({ error: "To'g'ri javoblar soni noto'g'ri" });
    return;
  }

  session.used = true;

  // Authoritative XP & stats calculation on server
  const diffCfg = getDifficultyConfig(data.difficulty);
  const accuracy = calculateAccuracy(data.correctCount, data.totalCount);
  const won = computeGameWin(accuracy, data.heartsLeft);
  const boundedScore = Math.min(data.score, data.totalCount * 500 + 2500);
  const baseXp = Math.max(18, Math.round(boundedScore / 14) + data.correctCount * 3);
  const dailyMult = data.isDailyBonus ? state.settings.dailyBonusMultiplier : 1;
  const rawXp = Math.round(baseXp * diffCfg.multiplier * dailyMult);

  const winterActive =
    state.settings.winterModeOverride !== null
      ? state.settings.winterModeOverride
      : isDefaultWinterSeason();
  const eventMult = Math.max(
    state.settings.eventMultiplier,
    isNewYearCelebrationDay() ? 2 : 1
  );

  const xpOut = applyWinterAndEventXp(rawXp, {
    winterMode: winterActive,
    winterBonusPct: state.settings.winterBonusPct,
    eventMultiplier: eventMult,
  });

  const finalXp = Math.min(state.settings.maxSessionXpPerGame, xpOut.totalXp);
  const coinsEarned = accuracy >= 60 && data.heartsLeft > 0 ? Math.max(5, Math.round(rawXp / 8)) : 2;
  const todayStr = getTodayDateString();
  const streakRes = calculateStreak(user.lastPlayDate, user.streak, todayStr);

  user.xp += finalXp;
  user.level = calculateLevel(user.xp).level;
  user.streak = streakRes.streak;
  user.bestStreak = Math.max(user.bestStreak, streakRes.streak);
  user.lastPlayDate = streakRes.updatedLastPlayDate;
  user.coins += coinsEarned;
  user.todayMinutes += Math.max(1, Math.round(data.durationSec / 60));
  user.gamesPlayed += 1;
  user.gamesWon += won ? 1 : 0;
  user.correctAnswers += data.correctCount;
  user.totalAnswers += data.totalCount;
  user.lastActiveAt = new Date().toISOString();

  const weekKey = getTashkentWeekInfo().weekStartKey;
  let weeklyRow = state.weeklyScores.find(
    (w) => w.weekStartKey === weekKey && w.userId === user.id
  );
  if (!weeklyRow) {
    weeklyRow = {
      weekStartKey: weekKey,
      userId: user.id,
      xp: 0,
      prevRank: null,
      winnerMarked: false,
      prizeSent: false,
      updatedAt: new Date().toISOString(),
    };
    state.weeklyScores.push(weeklyRow);
  }
  weeklyRow.xp += finalXp;
  weeklyRow.updatedAt = new Date().toISOString();

  const resultRecord = {
    id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId: user.id,
    userName: user.name,
    gameId: data.gameId,
    difficulty: data.difficulty,
    score: boundedScore,
    xpEarned: finalXp,
    winterBonusXp: xpOut.winterBonusXp,
    coinsEarned,
    correctCount: data.correctCount,
    totalCount: data.totalCount,
    accuracy,
    durationSec: data.durationSec,
    won,
    idempotencyKey: data.idempotencyKey,
    createdAt: new Date().toISOString(),
  };
  state.gameResults.unshift(resultRecord);
  state.gameResults = state.gameResults.slice(0, 1000);
  db.save();

  const lb = computeLeaderboardRanks(state.weeklyScores, state.users, weekKey, user.id, 50);

  realtimeHub.broadcast({
    type: 'leaderboard:update',
    entries: lb.entries,
  });
  realtimeHub.broadcast({
    type: 'activity:new',
    item: resultRecord,
  });

  res.json({
    result: resultRecord,
    user: {
      xp: user.xp,
      level: user.level,
      streak: user.streak,
      coins: user.coins,
      todayMinutes: user.todayMinutes,
      lastPlayDate: user.lastPlayDate,
    },
    stats: {
      totalXp: user.xp,
      gamesPlayed: user.gamesPlayed,
      gamesWon: user.gamesWon,
      correctAnswers: user.correctAnswers,
      totalAnswers: user.totalAnswers,
      accuracy: calculateAccuracy(user.correctAnswers, user.totalAnswers),
      bestStreak: user.bestStreak,
    },
    leaderboard: lb.entries,
    userRank: lb.userRank,
    xpToNextRank: lb.xpToNextRank,
  });
});

export default gamesRouter;
