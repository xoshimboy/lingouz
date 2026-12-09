import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { serverConfig } from '../config.ts';
import { computeLeaderboardRanks, db, resolveUserAdminRole, type DbUser } from '../db.ts';
import {
  createRateLimiter,
  detectImageFile,
  hashPasscode,
  parseMiniAppTelegramUser,
  safeResolveWithin,
  signJwt,
  verifyPasscode,
} from '../security.ts';
import { calculateLevel } from '../../src/lib/logic.ts';
import { getTashkentWeekInfo } from '../../src/lib/winter.ts';
import { requireUserAuth, type AuthedRequest } from './middleware.ts';

const authRouter = Router();
const emailAuthLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 30 });

const PRESET_PORTRAITS = [
  '/avatars/avatar-aziz.jpg',
  '/avatars/avatar-madina.jpg',
  '/avatars/avatar-jasur.jpg',
  '/avatars/avatar-sevara.jpg',
];

function pickPortraitForSeed(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return PRESET_PORTRAITS[hash % PRESET_PORTRAITS.length];
}

const AuthSchema = z.object({
  initData: z.string().optional(),
  telegramUser: z
    .object({
      id: z.union([z.number().int().positive(), z.string().regex(/^\d{1,20}$/)]),
      first_name: z.string().max(64).optional(),
      last_name: z.string().max(64).optional(),
      username: z.string().max(40).optional(),
      photo_url: z.string().max(512).optional(),
    })
    .optional(),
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
  const { initData, telegramUser, referralCode, devGuest } = parsed.data;
  const weekKey = getTashkentWeekInfo().weekStartKey;
  let user: DbUser | undefined;
  let resolvedRef = referralCode || undefined;

  const miniAppData =
    initData || telegramUser ? parseMiniAppTelegramUser(initData, telegramUser) : null;

  if (miniAppData) {
    const tgId = String(miniAppData.user.id);
    if (!resolvedRef && miniAppData.startParam?.startsWith('ref_')) {
      resolvedRef = miniAppData.startParam.slice(4);
    }

    user = state.users.find((u) => u.telegramId === tgId);
    const fullName = [miniAppData.user.first_name, miniAppData.user.last_name]
      .filter(Boolean)
      .join(' ')
      .trim();

    if (!user) {
      const today = new Date().toISOString().slice(0, 10);
      user = {
        id: `tg-${tgId}`,
        telegramId: tgId,
        username: miniAppData.user.username,
        name: fullName || miniAppData.user.username || 'Talaba',
        avatar: miniAppData.user.photo_url || pickPortraitForSeed(tgId),
        xp: 0,
        level: 'A1',
        streak: 0,
        bestStreak: 0,
        lastPlayDate: today,
        coins: 0,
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
      if (fullName) user.name = fullName;
      if (miniAppData.user.username) user.username = miniAppData.user.username;
      if (miniAppData.user.photo_url && !user.avatar.startsWith('/api/media/avatars/')) {
        user.avatar = miniAppData.user.photo_url;
      }
      user.lastActiveAt = new Date().toISOString();
    }
  } else if (devGuest || !initData) {
    user =
      state.users.find((u) => u.id === 'user-guest') ||
      state.users.find((u) => u.id === 'user-azizbek') ||
      state.users[0];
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
    avatar: pickPortraitForSeed(normalizedEmail),
    xp: 0,
    level: 'A1',
    streak: 0,
    bestStreak: 0,
    lastPlayDate: today,
    coins: 0,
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

authRouter.put('/profile', requireUserAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(40).optional(),
    dailyGoalMinutes: z.union([z.literal(10), z.literal(20), z.literal(30), z.literal(45)]).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Profil ma'lumotlari noto'g'ri" });
    return;
  }
  const user = db.getState().users.find((u) => u.id === req.auth?.sub);
  if (!user) {
    res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    return;
  }
  if (parsed.data.name) user.name = parsed.data.name;
  if (parsed.data.dailyGoalMinutes) user.dailyGoalMinutes = parsed.data.dailyGoalMinutes;
  db.save();
  res.json({ user: serializeUserForClient(user) });
});

authRouter.post('/avatar', requireUserAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    presetUrl: z.string().max(120).optional(),
    fileName: z.string().max(120).optional(),
    base64Data: z.string().max(4_000_000).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Rasm ma'lumotlari noto'g'ri" });
    return;
  }

  const user = db.getState().users.find((u) => u.id === req.auth?.sub);
  if (!user) {
    res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    return;
  }

  if (parsed.data.presetUrl) {
    if (!PRESET_PORTRAITS.includes(parsed.data.presetUrl)) {
      res.status(400).json({ error: "Tanlangan rasm ro'yxatda yo'q" });
      return;
    }
    user.avatar = parsed.data.presetUrl;
    db.save();
    res.json({ avatar: user.avatar, user: serializeUserForClient(user) });
    return;
  }

  if (!parsed.data.base64Data) {
    res.status(400).json({ error: 'Rasm faylini tanlang' });
    return;
  }

  const cleanBase64 = parsed.data.base64Data.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length > 2_500_000) {
    res.status(400).json({ error: 'Maksimal rasm hajmi 2.5 MB' });
    return;
  }

  const detected = detectImageFile(buffer);
  if (!detected) {
    res.status(400).json({ error: 'Faqat PNG, JPG yoki WEBP rasm yuklash mumkin' });
    return;
  }

  fs.mkdirSync(serverConfig.avatarsDir, { recursive: true });
  const fileName = `u-${crypto.randomBytes(8).toString('hex')}${detected.ext}`;
  const target = path.join(serverConfig.avatarsDir, fileName);
  fs.writeFileSync(target, buffer);

  user.avatar = `/api/media/avatars/${fileName}`;
  db.save();
  res.json({ avatar: user.avatar, user: serializeUserForClient(user) });
});

authRouter.get('/avatar-file/:fileName', (req, res) => {
  const resolved = safeResolveWithin(serverConfig.avatarsDir, req.params.fileName);
  if (!resolved || !fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(resolved);
});

export default authRouter;
