import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { serverConfig } from '../config.ts';
import { computeLeaderboardRanks, db, resolveUserAdminRole, type DbUser } from '../db.ts';
import {
  createRateLimiter,
  hashPasscode,
  signJwt,
  verifyPasscode,
  verifyTelegramInitData,
} from '../security.ts';
import { calculateLevel } from '../../src/lib/logic.ts';
import { getTashkentWeekInfo } from '../../src/lib/winter.ts';
import { requireUserAuth, type AuthedRequest } from './middleware.ts';

const authRouter = Router();
const emailAuthLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 30 });

const AuthSchema = z.object({
  initData: z.string().optional(),
  referralCode: z.string().max(64).nullable().optional(),
  devGuest: z.boolean().optional(),
});

function serializeUserForClient(u: DbUser) {
  const adminRole = resolveUserAdminRole(db.getState(), u);
  return {
    id: u.id,
    telegramId: u.telegramId,
    username: u.username,
    email: u.email,
    name: u.name,
    avatar: u.avatar,
    xp: u.xp,
    level: u.level,
    streak: u.streak,
    lastPlayDate: u.lastPlayDate,
    coins: u.coins,
    dailyGoalMinutes: u.dailyGoalMinutes,
    todayMinutes: u.todayMinutes,
    isAdmin: Boolean(adminRole),
    adminRole,
  };
}

function serializeStatsForClient(u: DbUser) {
  const accuracy =
    u.totalAnswers > 0 ? Math.round((u.correctAnswers / u.totalAnswers) * 100) : 0;
  return {
    totalXp: u.xp,
    wordsMastered: u.wordsMastered,
    lessonsCompleted: u.lessonsCompleted,
    gamesPlayed: u.gamesPlayed,
    gamesWon: u.gamesWon,
    correctAnswers: u.correctAnswers,
    totalAnswers: u.totalAnswers,
    accuracy,
    bestStreak: u.bestStreak,
  };
}

function buildAuthPayloadResponse(user: DbUser, weekKey: string) {
  const state = db.getState();
  const token = signJwt(
    { sub: user.id, kind: 'user', name: user.name },
    serverConfig.jwtSecret,
    60 * 60 * 24 * 7
  );
  const lb = computeLeaderboardRanks(
    state.weeklyScores,
    state.users,
    weekKey,
    user.id,
    50
  );

  return {
    token,
    user: serializeUserForClient(user),
    stats: serializeStatsForClient(user),
    leaderboard: lb.entries,
    userRank: lb.userRank,
    xpToNextRank: lb.xpToNextRank,
    settings: {
      winterModeOverride: state.settings.winterModeOverride,
      winterBonusPct: state.settings.winterBonusPct,
      eventMultiplier: state.settings.eventMultiplier,
      maintenanceMode: state.settings.maintenanceMode,
    },
  };
}

authRouter.post('/telegram', (req, res) => {
  const parsed = AuthSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "So'rov ma'lumotlari noto'g'ri" });
    return;
  }

  const state = db.getState();
  const { initData, referralCode, devGuest } = parsed.data;
  const weekKey = getTashkentWeekInfo().weekStartKey;
  let user: DbUser | undefined;
  let resolvedRef = referralCode || undefined;

  if (initData) {
    const verified = verifyTelegramInitData(initData, serverConfig.botToken);
    if (!verified) {
      res.status(401).json({ error: 'Telegram initData imzosi yaroqsiz' });
      return;
    }
    const tgId = String(verified.user.id);
    if (!resolvedRef && verified.startParam?.startsWith('ref_')) {
      resolvedRef = verified.startParam.slice(4);
    }

    user = state.users.find((u) => u.telegramId === tgId);
    const fullName = [verified.user.first_name, verified.user.last_name]
      .filter(Boolean)
      .join(' ')
      .trim();

    if (!user) {
      const today = new Date().toISOString().slice(0, 10);
      user = {
        id: `tg-${tgId}`,
        telegramId: tgId,
        username: verified.user.username,
        name: fullName || verified.user.username || 'Talaba',
        avatar:
          verified.user.photo_url ||
          `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(tgId)}&backgroundColor=2a2b35`,
        xp: 0,
        level: 'A1',
        streak: 0,
        bestStreak: 0,
        lastPlayDate: today,
        coins: 50,
        dailyGoalMinutes: 20,
        todayMinutes: 0,
        gamesPlayed: 0,
        gamesWon: 0,
        correctAnswers: 0,
        totalAnswers: 0,
        wordsMastered: 0,
        lessonsCompleted: 0,
        isBanned: false,
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
      };
      state.users.push(user);
      state.weeklyScores.push({
        weekStartKey: weekKey,
        userId: user.id,
        xp: 0,
        prevRank: null,
        winnerMarked: false,
        prizeSent: false,
        updatedAt: new Date().toISOString(),
      });
    } else {
      user.name = fullName || user.name;
      if (verified.user.photo_url) user.avatar = verified.user.photo_url;
      user.lastActiveAt = new Date().toISOString();
    }
  } else if (devGuest && (!serverConfig.botToken || serverConfig.nodeEnv !== 'production')) {
    user = state.users.find((u) => u.id === 'user-azizbek') || state.users[0];
    if (user) {
      user.lastActiveAt = new Date().toISOString();
    }
  } else {
    res.status(401).json({ error: 'Telegram Mini App orqali kiring' });
    return;
  }

  if (!user) {
    res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    return;
  }
  if (user.isBanned) {
    res.status(403).json({ error: 'Hisobingiz bloklangan', reason: user.banReason || '' });
    return;
  }

  // Referral bonus (+50 coins each, once per referred user)
  if (resolvedRef && !user.referredBy) {
    const referrer = state.users.find(
      (u) => u.id === resolvedRef || u.telegramId === resolvedRef
    );
    if (referrer && referrer.id !== user.id) {
      const alreadyCredited = state.referrals.some((r) => r.referredId === user!.id);
      if (!alreadyCredited) {
        user.referredBy = referrer.id;
        user.coins += 50;
        referrer.coins += 50;
        state.referrals.push({
          id: `ref-${Date.now()}`,
          referrerId: referrer.id,
          referredId: user.id,
          coinsAwarded: 50,
          createdAt: new Date().toISOString(),
        });
      }
    }
  }

  user.level = calculateLevel(user.xp).level;
  db.save();
  res.json(buildAuthPayloadResponse(user, weekKey));
});

const RegisterEmailSchema = z.object({
  name: z.string().trim().min(2).max(40),
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(72),
});

authRouter.post('/email/register', emailAuthLimiter, (req, res) => {
  const parsed = RegisterEmailSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Ism, to'g'ri email va kamida 6 belgili parol kiriting" });
    return;
  }

  const state = db.getState();
  const normalizedEmail = parsed.data.email.toLowerCase();
  const existing = state.users.find((u) => u.email?.toLowerCase() === normalizedEmail);
  if (existing) {
    res.status(409).json({ error: "Bu email bilan hisob allaqachon ro'yxatdan o'tgan" });
    return;
  }

  const weekKey = getTashkentWeekInfo().weekStartKey;
  const today = new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();
  const numericUserId = String(crypto.randomInt(10000000, 99999999));

  const newUser: DbUser = {
    id: `usr-${crypto.randomBytes(6).toString('hex')}`,
    telegramId: numericUserId,
    email: normalizedEmail,
    passwordHash: hashPasscode(parsed.data.password),
    name: parsed.data.name,
    avatar: `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(
      parsed.data.name
    )}&backgroundColor=2a2b35`,
    xp: 0,
    level: 'A1',
    streak: 0,
    bestStreak: 0,
    lastPlayDate: today,
    coins: 50,
    dailyGoalMinutes: 20,
    todayMinutes: 0,
    gamesPlayed: 0,
    gamesWon: 0,
    correctAnswers: 0,
    totalAnswers: 0,
    wordsMastered: 0,
    lessonsCompleted: 0,
    isBanned: false,
    createdAt: nowIso,
    lastActiveAt: nowIso,
  };

  state.users.push(newUser);
  state.weeklyScores.push({
    weekStartKey: weekKey,
    userId: newUser.id,
    xp: 0,
    prevRank: null,
    winnerMarked: false,
    prizeSent: false,
    updatedAt: nowIso,
  });

  db.save();
  res.json(buildAuthPayloadResponse(newUser, weekKey));
});

const LoginEmailSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(72),
});

authRouter.post('/email/login', emailAuthLimiter, (req, res) => {
  const parsed = LoginEmailSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Email va parolni to'g'ri kiriting" });
    return;
  }

  const state = db.getState();
  const normalizedEmail = parsed.data.email.toLowerCase();
  const user = state.users.find((u) => u.email?.toLowerCase() === normalizedEmail);
  if (!user || !user.passwordHash || !verifyPasscode(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: "Email yoki parol noto'g'ri" });
    return;
  }

  if (user.isBanned) {
    res.status(403).json({ error: 'Hisobingiz bloklangan', reason: user.banReason || '' });
    return;
  }

  user.lastActiveAt = new Date().toISOString();
  const weekKey = getTashkentWeekInfo().weekStartKey;
  db.save();
  res.json(buildAuthPayloadResponse(user, weekKey));
});

authRouter.get('/me', requireUserAuth, (req: AuthedRequest, res) => {
  const state = db.getState();
  const user = state.users.find((u) => u.id === req.auth?.sub);
  if (!user) {
    res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    return;
  }
  res.json({
    user: serializeUserForClient(user),
    stats: serializeStatsForClient(user),
  });
});

export default authRouter;
