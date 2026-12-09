import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { serverConfig } from '../config.ts';
import { computeLeaderboardRanks, db, type AdminRole, type DbMusicTrack } from '../db.ts';
import {
  createRateLimiter,
  detectAudioFile,
  detectImageFile,
  hashPasscode,
  safeResolveWithin,
  signJwt,
  verifyPasscode,
} from '../security.ts';
import { ttsService } from '../services/tts.ts';
import { realtimeHub } from '../ws.ts';
import { calculateAccuracy, calculateLevel } from '../../src/lib/logic.ts';
import { getTashkentWeekInfo } from '../../src/lib/winter.ts';
import { requireAdminAuth, type AuthedRequest } from './middleware.ts';

const adminRouter = Router();
const loginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 25 });

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? '');
  // Prevent CSV formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

adminRouter.get('/status', (_req, res) => {
  const state = db.getState();
  const hasPasscodeAdmin = state.adminUsers.some((a) => Boolean(a.passcodeHash));
  res.json({
    needsBootstrap: !hasPasscodeAdmin && !serverConfig.adminPasscode,
    ttsConfigured: ttsService.isConfigured(),
  });
});

adminRouter.post('/bootstrap', loginLimiter, (req, res) => {
  const state = db.getState();
  const hasPasscodeAdmin = state.adminUsers.some((a) => Boolean(a.passcodeHash));
  if (hasPasscodeAdmin || serverConfig.adminPasscode) {
    res.status(409).json({ error: 'Admin hisob allaqachon yaratilgan' });
    return;
  }

  const schema = z.object({
    name: z.string().trim().min(2).max(40).optional().default('Bosh Admin'),
    passcode: z.string().min(8).max(72),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Kamida 8 belgili parol kiriting' });
    return;
  }

  const owner = {
    id: `adm-${Date.now()}`,
    name: parsed.data.name || 'Bosh Admin',
    role: 'owner' as const,
    passcodeHash: hashPasscode(parsed.data.passcode),
    createdAt: new Date().toISOString(),
  };
  state.adminUsers.push(owner);
  db.addAudit(
    owner.id,
    owner.name,
    'ADMIN_BOOTSTRAP',
    'admin',
    owner.id,
    'Birinchi Bosh admin yaratildi'
  );
  db.save();

  const token = signJwt(
    { sub: owner.id, kind: 'admin', role: owner.role, name: owner.name },
    serverConfig.jwtSecret,
    60 * 60 * 12
  );
  res.json({
    token,
    admin: { id: owner.id, name: owner.name, role: owner.role },
  });
});

adminRouter.post('/login', loginLimiter, (req, res) => {
  const schema = z.object({
    passcode: z.string().min(1).max(72),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Admin parolini kiriting' });
    return;
  }

  const state = db.getState();
  const { passcode } = parsed.data;

  if (serverConfig.adminPasscode) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(serverConfig.adminPasscode);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      const token = signJwt(
        { sub: 'adm-env-owner', kind: 'admin', role: 'owner', name: 'Bosh Admin' },
        serverConfig.jwtSecret,
        60 * 60 * 12
      );
      res.json({ token, admin: { id: 'adm-env-owner', name: 'Bosh Admin', role: 'owner' } });
      return;
    }
  }

  const matched = state.adminUsers.find(
    (a) => a.passcodeHash && verifyPasscode(passcode, a.passcodeHash)
  );
  if (!matched) {
    res.status(401).json({ error: "Parol noto'g'ri" });
    return;
  }

  const token = signJwt(
    { sub: matched.id, kind: 'admin', role: matched.role, name: matched.name },
    serverConfig.jwtSecret,
    60 * 60 * 12
  );
  res.json({
    token,
    admin: { id: matched.id, name: matched.name, role: matched.role },
  });
});

// 1. Dashboard Overview
adminRouter.get('/analytics/overview', requireAdminAuth(), (req, res) => {
  const days = Math.min(30, Math.max(7, Number(req.query.days || 14)));
  const state = db.getState();
  const now = Date.now();
  const oneDay = 86400_000;

  const activeUsers1d = state.users.filter(
    (u) => !u.isBanned && now - new Date(u.lastActiveAt).getTime() <= oneDay
  ).length;
  const activeUsers7d = state.users.filter(
    (u) => !u.isBanned && now - new Date(u.lastActiveAt).getTime() <= 7 * oneDay
  ).length;
  const activeUsers30d = state.users.filter(
    (u) => !u.isBanned && now - new Date(u.lastActiveAt).getTime() <= 30 * oneDay
  ).length;

  const totalAnswers = state.users.reduce((s, u) => s + u.totalAnswers, 0);
  const totalCorrect = state.users.reduce((s, u) => s + u.correctAnswers, 0);
  const avgAccuracy = calculateAccuracy(totalCorrect, totalAnswers);

  // Retention approximations based on active cohorts
  const totalNonBanned = Math.max(1, state.users.filter((u) => !u.isBanned).length);
  const d1Retention = Math.min(100, Math.round((activeUsers1d / totalNonBanned) * 100));
  const d7Retention = Math.min(100, Math.round((activeUsers7d / totalNonBanned) * 100));
  const d30Retention = Math.min(100, Math.round((activeUsers30d / totalNonBanned) * 100));

  const series: Array<{ date: string; plays: number; xp: number; activeUsers: number }> = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * oneDay);
    const key = d.toISOString().slice(0, 10);
    const dayResults = state.gameResults.filter((r) => r.createdAt.slice(0, 10) === key);
    const dayXp = dayResults.reduce((s, r) => s + r.xpEarned, 0);
    const uniquePlayers = new Set(dayResults.map((r) => r.userId)).size;
    series.push({
      date: key.slice(5),
      plays: dayResults.length,
      xp: dayXp,
      activeUsers: uniquePlayers || (i === 0 ? activeUsers1d : Math.max(1, Math.round(activeUsers7d * 0.6))),
    });
  }

  res.json({
    kpis: {
      totalUsers: state.users.length,
      dau: activeUsers1d,
      wau: activeUsers7d,
      mau: activeUsers30d,
      d1Retention,
      d7Retention,
      d30Retention,
      totalGames: state.users.reduce((s, u) => s + u.gamesPlayed, 0),
      avgAccuracy,
      ttsRequestsMonth: state.ttsUsage.requestsCount,
      ttsCacheHits: state.ttsUsage.cacheHits,
      onlineNow: realtimeHub.getOnlineCount(),
    },
    series,
    recentActivity: state.gameResults.slice(0, 12),
  });
});

// 2. Haftalik reyting
adminRouter.get('/leaderboard', requireAdminAuth(), (req, res) => {
  const state = db.getState();
  const currentWeek = getTashkentWeekInfo().weekStartKey;
  const weekKey = String(req.query.week || currentWeek);
  const q = String(req.query.q || '').trim().toLowerCase();

  const weeks = Array.from(
    new Set([currentWeek, ...state.weeklyScores.map((w) => w.weekStartKey)])
  ).sort((a, b) => b.localeCompare(a));

  const lb = computeLeaderboardRanks(state.weeklyScores, state.users, weekKey, undefined, 200);
  const filtered = q
    ? lb.entries.filter((e) => e.name.toLowerCase().includes(q))
    : lb.entries;

  const enriched = filtered.map((e) => {
    const row = state.weeklyScores.find((w) => w.weekStartKey === weekKey && w.userId === e.id);
    const user = state.users.find((u) => u.id === e.id);
    return {
      ...e,
      telegramId: user?.telegramId || '',
      winnerMarked: Boolean(row?.winnerMarked),
      prizeSent: Boolean(row?.prizeSent),
    };
  });

  res.json({ weekStartKey: weekKey, weeks, entries: enriched });
});

adminRouter.get('/leaderboard/export.csv', requireAdminAuth(), (req, res) => {
  const state = db.getState();
  const weekKey = String(req.query.week || getTashkentWeekInfo().weekStartKey);
  const lb = computeLeaderboardRanks(state.weeklyScores, state.users, weekKey, undefined, 500);

  const header = ['Rank', 'UserId', 'Name', 'Level', 'WeeklyXP', 'TotalXP'].join(',');
  const lines = lb.entries.map((e) =>
    [
      escapeCsvCell(e.rank ?? 0),
      escapeCsvCell(e.id),
      escapeCsvCell(e.name),
      escapeCsvCell(e.level),
      escapeCsvCell(e.weeklyXp),
      escapeCsvCell(e.totalXp ?? e.weeklyXp),
    ].join(',')
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="reyting-${weekKey}.csv"`);
  res.send([header, ...lines].join('\n'));
});

adminRouter.post('/leaderboard/remove', requireAdminAuth(['owner', 'admin', 'moderator']), (req: AuthedRequest, res) => {
  const schema = z.object({ userId: z.string(), weekStartKey: z.string() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Ma'lumot noto'g'ri" });
    return;
  }
  const state = db.getState();
  state.weeklyScores = state.weeklyScores.filter(
    (w) => !(w.userId === parsed.data.userId && w.weekStartKey === parsed.data.weekStartKey)
  );
  db.addAudit(
    req.auth!.sub,
    req.auth!.name || 'Admin',
    'LEADERBOARD_REMOVE',
    'weeklyScore',
    parsed.data.userId,
    `${parsed.data.weekStartKey} reytingidan olib tashlandi`
  );
  db.save();

  const lb = computeLeaderboardRanks(
    state.weeklyScores,
    state.users,
    parsed.data.weekStartKey,
    undefined,
    50
  );
  realtimeHub.broadcast({ type: 'leaderboard:update', entries: lb.entries });
  res.json({ ok: true });
});

adminRouter.post('/leaderboard/mark-winner', requireAdminAuth(['owner', 'admin']), async (req: AuthedRequest, res) => {
  const schema = z.object({
    userId: z.string(),
    weekStartKey: z.string(),
    sendMessage: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Ma'lumot noto'g'ri" });
    return;
  }

  const state = db.getState();
  const row = state.weeklyScores.find(
    (w) => w.userId === parsed.data.userId && w.weekStartKey === parsed.data.weekStartKey
  );
  const user = state.users.find((u) => u.id === parsed.data.userId);
  if (!row || !user) {
    res.status(404).json({ error: 'Ishtirokchi topilmadi' });
    return;
  }

  row.winnerMarked = true;
  if (parsed.data.sendMessage) {
    row.prizeSent = true;
    user.coins += 100;
  }
  db.addAudit(
    req.auth!.sub,
    req.auth!.name || 'Admin',
    'MARK_WINNER',
    'user',
    user.id,
    `${parsed.data.weekStartKey} g'olibi deb belgilandi (+100 tanga)`
  );
  db.save();
  res.json({ ok: true, row });
});

// 3. Foydalanuvchilar
adminRouter.get('/users', requireAdminAuth(), (req, res) => {
  const state = db.getState();
  const q = String(req.query.q || '').trim().toLowerCase();
  const level = String(req.query.level || 'all');
  const status = String(req.query.status || 'all');
  const sort = String(req.query.sort || 'xp_desc');
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(100, Math.max(5, Number(req.query.limit || 20)));

  let list = [...state.users];
  if (q) {
    list = list.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        u.telegramId.includes(q)
    );
  }
  if (level !== 'all') {
    list = list.filter((u) => u.level === level);
  }
  if (status === 'banned') list = list.filter((u) => u.isBanned);
  else if (status === 'active') list = list.filter((u) => !u.isBanned);

  list.sort((a, b) => {
    if (sort === 'streak_desc') return b.streak - a.streak;
    if (sort === 'recent') return b.lastActiveAt.localeCompare(a.lastActiveAt);
    if (sort === 'coins_desc') return b.coins - a.coins;
    return b.xp - a.xp;
  });

  const total = list.length;
  const items = list.slice((page - 1) * limit, page * limit);
  res.json({ items, total, page, limit });
});

adminRouter.get('/users/:id', requireAdminAuth(), (req, res) => {
  const state = db.getState();
  const user = state.users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    return;
  }
  const recentGames = state.gameResults.filter((r) => r.userId === user.id).slice(0, 20);
  const referrals = state.referrals.filter((r) => r.referrerId === user.id);
  const coursePassedCount = new Set(
    state.courseTestAttempts
      .filter((a) => a.userId === user.id && a.score >= 70)
      .map((a) => `${a.courseId}:${a.lessonId}`)
  ).size;
  res.json({
    user,
    recentGames,
    referrals,
    coursePassedCount,
  });
});



adminRouter.post('/users/:id/adjust', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const schema = z.object({
    xpDelta: z.number().int().min(-50000).max(50000).default(0),
    coinsDelta: z.number().int().min(-50000).max(50000).default(0),
    reason: z.string().trim().min(2).max(200),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Sabab va qiymatlarni to'g'ri kiriting" });
    return;
  }

  const state = db.getState();
  const user = state.users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    return;
  }

  user.xp = Math.max(0, user.xp + parsed.data.xpDelta);
  user.level = calculateLevel(user.xp).level;
  user.coins = Math.max(0, user.coins + parsed.data.coinsDelta);
  db.addAudit(
    req.auth!.sub,
    req.auth!.name || 'Admin',
    'USER_ADJUST',
    'user',
    user.id,
    `XP ${parsed.data.xpDelta >= 0 ? '+' : ''}${parsed.data.xpDelta}, Tanga ${parsed.data.coinsDelta >= 0 ? '+' : ''}${parsed.data.coinsDelta} · Sabab: ${parsed.data.reason}`
  );
  db.save();
  res.json({ user });
});

adminRouter.post('/users/:id/ban', requireAdminAuth(['owner', 'admin', 'moderator']), (req: AuthedRequest, res) => {
  const schema = z.object({
    banned: z.boolean(),
    reason: z.string().max(200).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Ma'lumot noto'g'ri" });
    return;
  }

  const state = db.getState();
  const user = state.users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    return;
  }
  user.isBanned = parsed.data.banned;
  user.banReason = parsed.data.reason || '';
  db.addAudit(
    req.auth!.sub,
    req.auth!.name || 'Admin',
    parsed.data.banned ? 'USER_BAN' : 'USER_UNBAN',
    'user',
    user.id,
    parsed.data.reason || (parsed.data.banned ? 'Bloklandi' : 'Blokdan chiqarildi')
  );
  db.save();
  res.json({ user });
});

adminRouter.post('/users/:id/reset', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const state = db.getState();
  const user = state.users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    return;
  }
  user.xp = 0;
  user.level = 'A1';
  user.streak = 0;
  user.gamesPlayed = 0;
  user.gamesWon = 0;
  user.correctAnswers = 0;
  user.totalAnswers = 0;
  user.wordsMastered = 0;
  db.addAudit(
    req.auth!.sub,
    req.auth!.name || 'Admin',
    'USER_RESET',
    'user',
    user.id,
    'Progress noldan tiklandi'
  );
  db.save();
  res.json({ user });
});



adminRouter.post('/users/:id/avatar', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const schema = z.object({
    avatarUrl: z.string().max(200).optional(),
    base64Data: z.string().max(4_000_000).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Rasm ma'lumotlari noto'g'ri" });
    return;
  }
  const user = db.getState().users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    return;
  }

  if (parsed.data.avatarUrl && /^(\/avatars\/|\/api\/media\/avatars\/)/.test(parsed.data.avatarUrl)) {
    user.avatar = parsed.data.avatarUrl;
  } else if (parsed.data.base64Data) {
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
    const fileName = `adm-u-${crypto.randomBytes(8).toString('hex')}${detected.ext}`;
    fs.writeFileSync(path.join(serverConfig.avatarsDir, fileName), buffer);
    user.avatar = `/api/media/avatars/${fileName}`;
  } else {
    res.status(400).json({ error: 'Rasm fayli yoki manzilini tanlang' });
    return;
  }

  db.addAudit(req.auth!.sub, req.auth!.name || 'Admin', 'USER_AVATAR_UPDATE', 'user', user.id, 'Profil rasmi yangilandi');
  db.save();
  res.json({ ok: true, avatar: user.avatar, user });
});

adminRouter.post('/upload/image', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const schema = z.object({
    folder: z.enum(['avatars', 'images']).default('images'),
    fileName: z.string().max(120).optional(),
    base64Data: z.string().min(20).max(4_000_000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Rasm formati noto'g'ri yoki hajmi juda katta" });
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
  const dir = parsed.data.folder === 'avatars' ? serverConfig.avatarsDir : serverConfig.imagesDir;
  fs.mkdirSync(dir, { recursive: true });
  const fileName = `img-${crypto.randomBytes(8).toString('hex')}${detected.ext}`;
  fs.writeFileSync(path.join(dir, fileName), buffer);
  const url = `/api/media/${parsed.data.folder}/${fileName}`;
  db.addAudit(req.auth!.sub, req.auth!.name || 'Admin', 'MEDIA_IMAGE_UPLOAD', 'media', fileName, url);
  res.json({ ok: true, url });
});

// 4. O'yinlar analitikasi
adminRouter.get('/analytics/games', requireAdminAuth(), (_req, res) => {
  const state = db.getState();
  const gameIds = [
    'memory-match',
    'speed-quiz',
    'listening-dictation',
    'word-scramble',
    'sentence-builder',
    'pronunciation-coach',
    'true-false-blitz',
  ] as const;

  const titles: Record<string, string> = {
    'memory-match': "Juftini toping",
    'speed-quiz': 'Tezkor viktorina',
    'listening-dictation': 'Tinglab yozing',
    'word-scramble': "So'z jumboq",
    'sentence-builder': 'Gap tuzish',
    'pronunciation-coach': 'Talaffuz murabbiyi',
    'true-false-blitz': "To'g'ri / Noto'g'ri",
  };

  const games = gameIds.map((id) => {
    const runs = state.gameResults.filter((r) => r.gameId === id);
    const played = runs.length;
    const wins = runs.filter((r) => r.won).length;
    const avgScore = played ? Math.round(runs.reduce((s, r) => s + r.score, 0) / played) : 0;
    const avgDuration = played ? Math.round(runs.reduce((s, r) => s + r.durationSec, 0) / played) : 0;
    const diffDist = {
      easy: runs.filter((r) => r.difficulty === 'easy').length,
      medium: runs.filter((r) => r.difficulty === 'medium').length,
      hard: runs.filter((r) => r.difficulty === 'hard').length,
    };
    return {
      id,
      title: titles[id],
      played,
      winRate: played ? Math.round((wins / played) * 100) : 0,
      avgScore,
      avgDuration,
      diffDist,
    };
  });

  const hardestWords = [...state.words]
    .sort((a, b) => (b.wrongRatePct || 0) - (a.wrongRatePct || 0))
    .slice(0, 8);

  res.json({ games, hardestWords });
});

// 5. So'zlar va gaplar boshqaruvi
adminRouter.get('/words', requireAdminAuth(), (req, res) => {
  const state = db.getState();
  const q = String(req.query.q || '').trim().toLowerCase();
  const level = String(req.query.level || 'all');
  const status = String(req.query.status || 'all');
  let items = state.words;
  if (q) {
    items = items.filter(
      (w) =>
        w.en.toLowerCase().includes(q) ||
        w.uz.toLowerCase().includes(q) ||
        w.category.toLowerCase().includes(q)
    );
  }
  if (level !== 'all') items = items.filter((w) => w.level === level);
  if (status !== 'all') items = items.filter((w) => w.status === status);
  res.json({ words: items, sentences: state.sentences });
});

adminRouter.post('/words', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const schema = z.object({
    en: z.string().trim().min(1).max(60),
    uz: z.string().trim().min(1).max(80),
    level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
    category: z.string().trim().min(1).max(40),
    ipa: z.string().trim().max(60).default('/.../'),
    example: z.string().trim().max(240).default(''),
    exampleUz: z.string().trim().max(240).default(''),
    imageUrl: z.string().trim().max(240).optional(),
    status: z.enum(['published', 'draft']).default('published'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "So'z ma'lumotlari to'liq emas" });
    return;
  }
  const word = {
    id: `w-${Date.now()}`,
    ...parsed.data,
    wrongRatePct: 0,
    createdAt: new Date().toISOString(),
  };
  db.getState().words.unshift(word);
  db.addAudit(req.auth!.sub, req.auth!.name || 'Admin', 'WORD_CREATE', 'word', word.id, word.en);
  db.save();
  res.json({ word });
});

adminRouter.put('/words/:id', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const state = db.getState();
  const word = state.words.find((w) => w.id === req.params.id);
  if (!word) {
    res.status(404).json({ error: "So'z topilmadi" });
    return;
  }
  Object.assign(word, req.body);
  db.addAudit(req.auth!.sub, req.auth!.name || 'Admin', 'WORD_UPDATE', 'word', word.id, word.en);
  db.save();
  res.json({ word });
});

adminRouter.delete('/words/:id', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const state = db.getState();
  state.words = state.words.filter((w) => w.id !== req.params.id);
  db.addAudit(req.auth!.sub, req.auth!.name || 'Admin', 'WORD_DELETE', 'word', req.params.id, "O'chirildi");
  db.save();
  res.json({ ok: true });
});

adminRouter.post('/words/import', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const schema = z.object({
    items: z
      .array(
        z.object({
          en: z.string().min(1),
          uz: z.string().min(1),
          level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']).default('A1'),
          category: z.string().default('Umumiy'),
          ipa: z.string().default(''),
          example: z.string().default(''),
          exampleUz: z.string().default(''),
        })
      )
      .min(1)
      .max(500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Import JSON formati noto'g'ri" });
    return;
  }
  const state = db.getState();
  const created = parsed.data.items.map((item, idx) => ({
    id: `w-imp-${Date.now()}-${idx}`,
    ...item,
    status: 'published' as const,
    wrongRatePct: 0,
    createdAt: new Date().toISOString(),
  }));
  state.words.unshift(...created);
  db.addAudit(req.auth!.sub, req.auth!.name || 'Admin', 'WORD_IMPORT', 'word', 'bulk', `${created.length} ta so'z import qilindi`);
  db.save();
  res.json({ importedCount: created.length });
});

adminRouter.post('/sentences', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const schema = z.object({
    en: z.string().min(2).max(260),
    uz: z.string().min(2).max(260),
    level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
    category: z.string().default('Umumiy'),
    status: z.enum(['published', 'draft']).default('published'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Gap ma'lumotlari noto'g'ri" });
    return;
  }
  const sentence = {
    id: `sent-${Date.now()}`,
    ...parsed.data,
    createdAt: new Date().toISOString(),
  };
  db.getState().sentences.unshift(sentence);
  db.addAudit(req.auth!.sub, req.auth!.name || 'Admin', 'SENTENCE_CREATE', 'sentence', sentence.id, sentence.en);
  db.save();
  res.json({ sentence });
});

adminRouter.delete('/sentences/:id', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const state = db.getState();
  state.sentences = state.sentences.filter((s) => s.id !== req.params.id);
  db.save();
  res.json({ ok: true });
});

// 6. E'lonlar va xabarnoma
adminRouter.get('/announcements', requireAdminAuth(), (_req, res) => {
  res.json({ announcements: db.getState().announcements });
});

adminRouter.post('/announcements', requireAdminAuth(['owner', 'admin']), async (req: AuthedRequest, res) => {
  const schema = z.object({
    title: z.string().trim().min(2).max(120),
    body: z.string().trim().min(2).max(1200),
    imageUrl: z.string().trim().max(240).optional(),
    segment: z.enum(['all', 'active7d', 'inactive', 'top50', 'winter']).default('all'),
    sendNow: z.boolean().default(true),
    scheduledFor: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "E'lon maydonlarini to'ldiring" });
    return;
  }

  const state = db.getState();
  const now = Date.now();
  const sevenDays = 7 * 86400_000;
  let targets = state.users.filter((u) => !u.isBanned);

  if (parsed.data.segment === 'active7d') {
    targets = targets.filter((u) => now - new Date(u.lastActiveAt).getTime() <= sevenDays);
  } else if (parsed.data.segment === 'inactive') {
    targets = targets.filter((u) => now - new Date(u.lastActiveAt).getTime() > sevenDays);
  } else if (parsed.data.segment === 'top50') {
    targets = [...targets].sort((a, b) => b.xp - a.xp).slice(0, 50);
  }

  let sentCount = 0;
  const failedCount = 0;
  if (parsed.data.sendNow) {
    sentCount = targets.length;
    realtimeHub.broadcast({
      type: 'announcement:new',
      title: parsed.data.title,
      body: parsed.data.body,
      imageUrl: parsed.data.imageUrl,
    });
  }

  const announcement = {
    id: `ann-${Date.now()}`,
    title: parsed.data.title,
    body: parsed.data.body,
    imageUrl: parsed.data.imageUrl,
    segment: parsed.data.segment,
    status: parsed.data.sendNow ? ('sent' as const) : ('scheduled' as const),
    scheduledFor: parsed.data.scheduledFor,
    sentCount,
    failedCount,
    createdAt: new Date().toISOString(),
    sentAt: parsed.data.sendNow ? new Date().toISOString() : undefined,
  };

  state.announcements.unshift(announcement);
  db.addAudit(
    req.auth!.sub,
    req.auth!.name || 'Admin',
    'ANNOUNCEMENT_SEND',
    'announcement',
    announcement.id,
    `${announcement.segment} segmentiga yuborildi (${sentCount} ta)`
  );
  db.save();
  res.json({ announcement });
});

// 7. Ovoz sozlamalari (Kamronbek TTS + custom uploads)
adminRouter.get('/tts/assets', requireAdminAuth(), (_req, res) => {
  const state = db.getState();
  res.json({
    assets: state.soundAssets,
    usage: state.ttsUsage,
    errors: state.ttsErrors,
    ttsConfigured: ttsService.isConfigured(),
  });
});

adminRouter.put('/tts/assets/:key', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const schema = z.object({
    text: z.string().trim().min(1).max(200).optional(),
    enabled: z.boolean().optional(),
    volume: z.number().min(0).max(1.5).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Ovoz sozlamalari noto'g'ri" });
    return;
  }

  const state = db.getState();
  const asset = state.soundAssets.find((a) => a.key === req.params.key);
  if (!asset) {
    res.status(404).json({ error: 'Hodisa topilmadi' });
    return;
  }
  if (parsed.data.text !== undefined) asset.text = parsed.data.text;
  if (parsed.data.enabled !== undefined) asset.enabled = parsed.data.enabled;
  if (parsed.data.volume !== undefined) asset.volume = parsed.data.volume;
  asset.updatedAt = new Date().toISOString();

  db.addAudit(
    req.auth!.sub,
    req.auth!.name || 'Admin',
    'TTS_ASSET_UPDATE',
    'soundAsset',
    asset.key,
    `"${asset.text}" (${asset.enabled ? 'yoqilgan' : "o'chirilgan"})`
  );
  db.save();
  realtimeHub.broadcast({ type: 'tts:assets', assets: state.soundAssets });
  res.json({ asset });
});

adminRouter.post('/tts/assets/:key/regenerate', requireAdminAuth(['owner', 'admin']), async (req: AuthedRequest, res) => {
  const state = db.getState();
  const asset = state.soundAssets.find((a) => a.key === req.params.key);
  if (!asset) {
    res.status(404).json({ error: 'Hodisa topilmadi' });
    return;
  }

  const result = await ttsService.getOrSynthesize({
    text: asset.text,
    voice: asset.voice || 'kamronbek',
    eventKey: asset.key,
  });

  db.addAudit(
    req.auth!.sub,
    req.auth!.name || 'Admin',
    'TTS_REGENERATE',
    'soundAsset',
    asset.key,
    result ? 'TTS audio yangilandi' : 'TTS API kaliti kiritilmagan (Web Audio fallback faol)'
  );

  res.json({
    ok: true,
    synthesized: Boolean(result),
    asset,
    usage: state.ttsUsage,
  });
});

adminRouter.post('/tts/assets/:key/upload', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const schema = z.object({
    fileName: z.string().min(3).max(120),
    base64Data: z.string().min(10).max(2_200_000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Fayl hajmi juda katta yoki format noto‘g‘ri' });
    return;
  }

  const state = db.getState();
  const asset = state.soundAssets.find((a) => a.key === req.params.key);
  if (!asset) {
    res.status(404).json({ error: 'Hodisa topilmadi' });
    return;
  }

  const cleanBase64 = parsed.data.base64Data.replace(/^data:audio\/[a-zA-Z0-9+.-]+;base64,/, '');
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length > 1_500_000) {
    res.status(400).json({ error: 'Maksimal audio hajmi 1.5 MB' });
    return;
  }

  const ext = parsed.data.fileName.toLowerCase().endsWith('.wav') ? '.wav' : '.mp3';
  const url = ttsService.saveCustomAudio(asset.key, ext, buffer);
  if (!url) {
    res.status(500).json({ error: 'Faylni saqlashda xatolik' });
    return;
  }

  asset.customAudioUrl = url;
  asset.updatedAt = new Date().toISOString();
  db.addAudit(req.auth!.sub, req.auth!.name || 'Admin', 'TTS_UPLOAD', 'soundAsset', asset.key, parsed.data.fileName);
  db.save();
  realtimeHub.broadcast({ type: 'tts:assets', assets: state.soundAssets });
  res.json({ asset });
});

// 8. Topshiriqlar va tadbirlar
adminRouter.get('/challenges-events', requireAdminAuth(), (_req, res) => {
  const state = db.getState();
  res.json({
    challenges: state.challenges,
    events: state.events,
    achievements: state.achievements,
    settings: state.settings,
  });
});

adminRouter.put('/challenges/:id', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const state = db.getState();
  const ch = state.challenges.find((c) => c.id === req.params.id);
  if (!ch) {
    res.status(404).json({ error: 'Topshiriq topilmadi' });
    return;
  }
  if (typeof req.body.title === 'string') ch.title = req.body.title;
  if (typeof req.body.target === 'number') ch.target = Math.max(1, req.body.target);
  if (typeof req.body.xpReward === 'number') ch.xpReward = Math.max(5, req.body.xpReward);
  db.addAudit(req.auth!.sub, req.auth!.name || 'Admin', 'CHALLENGE_UPDATE', 'challenge', ch.id, ch.title);
  db.save();
  res.json({ challenge: ch });
});

adminRouter.put('/events/:id', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const state = db.getState();
  const evt = state.events.find((e) => e.id === req.params.id);
  if (!evt) {
    res.status(404).json({ error: 'Tadbir topilmadi' });
    return;
  }
  if (typeof req.body.active === 'boolean') {
    evt.active = req.body.active;
    state.settings.eventMultiplier = evt.active ? evt.xpMultiplier : 1;
  }
  if (typeof req.body.xpMultiplier === 'number') {
    evt.xpMultiplier = Math.max(1, Math.min(5, req.body.xpMultiplier));
    if (evt.active) state.settings.eventMultiplier = evt.xpMultiplier;
  }
  db.addAudit(req.auth!.sub, req.auth!.name || 'Admin', 'EVENT_UPDATE', 'event', evt.id, `${evt.name} (${evt.active ? 'faol' : "o'chiq"})`);
  db.save();
  res.json({ event: evt, settings: state.settings });
});

// 9. Sozlamalar, Adminlar RBAC va Audit log
adminRouter.get('/settings', requireAdminAuth(), (_req, res) => {
  const state = db.getState();
  res.json({
    settings: state.settings,
    admins: state.adminUsers.map((a) => ({
      id: a.id,
      name: a.name,
      role: a.role,
      createdAt: a.createdAt,
    })),
    auditLogs: state.auditLogs.slice(0, 80),
  });
});

adminRouter.put('/settings', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const schema = z.object({
    winterModeOverride: z.boolean().nullable().optional(),
    winterBonusPct: z.number().int().min(0).max(100).optional(),
    eventMultiplier: z.number().min(1).max(5).optional(),
    dailyBonusMultiplier: z.number().min(1).max(5).optional(),
    maintenanceMode: z.boolean().optional(),
    snowParticlesDefault: z.enum(['low', 'medium', 'high']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Sozlamalar formati noto'g'ri" });
    return;
  }

  const state = db.getState();
  Object.assign(state.settings, parsed.data);
  db.addAudit(
    req.auth!.sub,
    req.auth!.name || 'Admin',
    'SETTINGS_UPDATE',
    'settings',
    'global',
    JSON.stringify(parsed.data)
  );
  db.save();
  res.json({ settings: state.settings });
});

adminRouter.post('/admins', requireAdminAuth(['owner']), (req: AuthedRequest, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(40),
    role: z.enum(['owner', 'admin', 'moderator']),
    passcode: z.string().min(8).max(72),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Admin nomi va kamida 8 belgili parol kiriting" });
    return;
  }

  const newAdmin = {
    id: `adm-${Date.now()}`,
    name: parsed.data.name,
    role: parsed.data.role,
    passcodeHash: hashPasscode(parsed.data.passcode),
    createdAt: new Date().toISOString(),
  };

  db.getState().adminUsers.push(newAdmin);
  db.addAudit(req.auth!.sub, req.auth!.name || 'Owner', 'ADMIN_ADD', 'admin', newAdmin.id, `${newAdmin.name} (${newAdmin.role})`);
  db.save();
  res.json({
    admin: {
      id: newAdmin.id,
      name: newAdmin.name,
      role: newAdmin.role,
      createdAt: newAdmin.createdAt,
    },
  });
});

adminRouter.delete('/admins/:id', requireAdminAuth(['owner']), (req: AuthedRequest, res) => {
  const state = db.getState();
  if (req.params.id === req.auth!.sub) {
    res.status(400).json({ error: "O'zingizni o'chira olmaysiz" });
    return;
  }
  state.adminUsers = state.adminUsers.filter((a) => a.id !== req.params.id);
  db.addAudit(req.auth!.sub, req.auth!.name || 'Owner', 'ADMIN_REMOVE', 'admin', req.params.id, "Admin o'chirildi");
  db.save();
  res.json({ ok: true });
});

// 10. Musiqa boshqaruvi (Admin Panel orqali qo'shish, yoqish/o'chirish, o'chirish)
adminRouter.get('/music', requireAdminAuth(), (_req, res) => {
  const state = db.getState();
  res.json({ tracks: state.musicTracks });
});

adminRouter.post('/music/upload', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const schema = z.object({
    title: z.string().trim().min(1).max(80),
    subtitle: z.string().trim().max(120).default("Admin qo'shgan fon musiqasi"),
    emoji: z.string().trim().max(8).default('🎵'),
    coverImageUrl: z.string().trim().max(240).optional(),
    fileName: z.string().min(3).max(160),
    base64Data: z.string().min(20).max(15_000_000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Musiqa ma'lumotlari noto'g'ri yoki fayl hajmi juda katta" });
    return;
  }

  const cleanBase64 = parsed.data.base64Data.replace(/^data:audio\/[a-zA-Z0-9+.-]+;base64,/, '');
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length > 10_500_000) {
    res.status(400).json({ error: 'Maksimal musiqa hajmi 10 MB' });
    return;
  }

  const detected = detectAudioFile(buffer, parsed.data.fileName);
  if (!detected) {
    res.status(400).json({ error: 'Faqat haqiqiy MP3, WAV, OGG yoki M4A audio yuklang' });
    return;
  }

  fs.mkdirSync(serverConfig.customMusicDir, { recursive: true });
  const fileName = `track-${crypto.randomBytes(6).toString('hex')}${detected.ext}`;
  fs.writeFileSync(path.join(serverConfig.customMusicDir, fileName), buffer);

  const track: DbMusicTrack = {
    id: `adm-music-${Date.now()}`,
    title: parsed.data.title,
    subtitle: parsed.data.subtitle || "Admin qo'shgan trek",
    emoji: parsed.data.emoji || '🎵',
    coverImageUrl: parsed.data.coverImageUrl || undefined,
    fileName,
    mimeType: detected.mime,
    sizeBytes: buffer.length,
    url: `/api/music/file/${encodeURIComponent(fileName)}`,
    enabled: true,
    createdAt: new Date().toISOString(),
  };

  db.getState().musicTracks.unshift(track);
  db.addAudit(req.auth!.sub, req.auth!.name || 'Admin', 'MUSIC_UPLOAD', 'music', track.id, track.title);
  db.save();
  realtimeHub.broadcast({ type: 'music:tracks' });
  res.json({ track });
});

adminRouter.put('/music/:id', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const schema = z.object({
    title: z.string().trim().min(1).max(80).optional(),
    subtitle: z.string().trim().max(120).optional(),
    emoji: z.string().trim().max(8).optional(),
    coverImageUrl: z.string().trim().max(240).optional(),
    enabled: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Musiqa ma'lumotlari noto'g'ri" });
    return;
  }
  const state = db.getState();
  const track = state.musicTracks.find((t) => t.id === req.params.id);
  if (!track) {
    res.status(404).json({ error: 'Musiqa topilmadi' });
    return;
  }
  Object.assign(track, parsed.data);
  db.addAudit(req.auth!.sub, req.auth!.name || 'Admin', 'MUSIC_UPDATE', 'music', track.id, track.title);
  db.save();
  realtimeHub.broadcast({ type: 'music:tracks' });
  res.json({ track });
});

adminRouter.delete('/music/:id', requireAdminAuth(['owner', 'admin']), (req: AuthedRequest, res) => {
  const state = db.getState();
  const track = state.musicTracks.find((t) => t.id === req.params.id);
  if (!track) {
    res.status(404).json({ error: 'Musiqa topilmadi' });
    return;
  }
  const resolved = safeResolveWithin(serverConfig.customMusicDir, track.fileName);
  if (resolved && fs.existsSync(resolved)) {
    try {
      fs.unlinkSync(resolved);
    } catch {
      // ignore
    }
  }
  state.musicTracks = state.musicTracks.filter((t) => t.id !== req.params.id);
  db.addAudit(req.auth!.sub, req.auth!.name || 'Admin', 'MUSIC_DELETE', 'music', track.id, track.title);
  db.save();
  realtimeHub.broadcast({ type: 'music:tracks' });
  res.json({ ok: true });
});

// 11. O'yinlar rasmlari boshqaruvi
const AdminGameIdSchema = z.enum([
  'memory-match',
  'speed-quiz',
  'listening-dictation',
  'word-scramble',
  'sentence-builder',
  'pronunciation-coach',
  'true-false-blitz',
]);

adminRouter.get('/games/images', requireAdminAuth(), (_req, res) => {
  res.json({ gameImages: db.getState().gameImages || {} });
});

adminRouter.post(
  '/games/:gameId/image',
  requireAdminAuth(['owner', 'admin']),
  (req: AuthedRequest, res) => {
    const gameParsed = AdminGameIdSchema.safeParse(req.params.gameId);
    if (!gameParsed.success) {
      res.status(400).json({ error: "Noto'g'ri o'yin ID" });
      return;
    }
    const schema = z.object({
      fileName: z.string().min(1).max(120).optional(),
      base64Data: z.string().min(16).max(8_000_000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Rasm ma'lumoti noto'g'ri" });
      return;
    }

    const base64Body = parsed.data.base64Data.includes(',')
      ? parsed.data.base64Data.split(',')[1]
      : parsed.data.base64Data;
    const buffer = Buffer.from(base64Body, 'base64');
    if (buffer.length < 32 || buffer.length > 4_000_000) {
      res.status(400).json({ error: 'Rasm hajmi 4 MB dan oshmasligi kerak' });
      return;
    }

    const detected = detectImageFile(buffer);
    if (!detected) {
      res.status(400).json({ error: 'Faqat PNG, JPG yoki WEBP rasm yuklang' });
      return;
    }

    fs.mkdirSync(serverConfig.imagesDir, { recursive: true });
    const outName = `game-${gameParsed.data}-${Date.now()}${detected.ext}`;
    const resolved = safeResolveWithin(serverConfig.imagesDir, outName);
    if (!resolved) {
      res.status(400).json({ error: 'Fayl nomi xato' });
      return;
    }

    const state = db.getState();
    const prevUrl = state.gameImages[gameParsed.data];
    if (prevUrl && prevUrl.startsWith('/api/media/images/')) {
      const oldResolved = safeResolveWithin(
        serverConfig.imagesDir,
        prevUrl.replace('/api/media/images/', '')
      );
      if (oldResolved && fs.existsSync(oldResolved)) {
        try {
          fs.unlinkSync(oldResolved);
        } catch {
          // ignore
        }
      }
    }

    fs.writeFileSync(resolved, buffer);
    const imageUrl = `/api/media/images/${outName}`;
    state.gameImages[gameParsed.data] = imageUrl;

    db.addAudit(
      req.auth!.sub,
      req.auth!.name || 'Admin',
      'GAME_IMAGE_UPLOAD',
      'game',
      gameParsed.data,
      `${gameParsed.data} o'yini rasmi yangilandi`
    );
    db.save();

    realtimeHub.broadcast({
      type: 'games:images',
      gameImages: state.gameImages,
    });

    res.json({ ok: true, imageUrl, gameImages: state.gameImages });
  }
);

adminRouter.delete(
  '/games/:gameId/image',
  requireAdminAuth(['owner', 'admin']),
  (req: AuthedRequest, res) => {
    const gameParsed = AdminGameIdSchema.safeParse(req.params.gameId);
    if (!gameParsed.success) {
      res.status(400).json({ error: "Noto'g'ri o'yin ID" });
      return;
    }

    const state = db.getState();
    const prevUrl = state.gameImages[gameParsed.data];
    if (prevUrl && prevUrl.startsWith('/api/media/images/')) {
      const oldResolved = safeResolveWithin(
        serverConfig.imagesDir,
        prevUrl.replace('/api/media/images/', '')
      );
      if (oldResolved && fs.existsSync(oldResolved)) {
        try {
          fs.unlinkSync(oldResolved);
        } catch {
          // ignore
        }
      }
    }

    delete state.gameImages[gameParsed.data];
    db.addAudit(
      req.auth!.sub,
      req.auth!.name || 'Admin',
      'GAME_IMAGE_DELETE',
      'game',
      gameParsed.data,
      `${gameParsed.data} o'yini rasmi o'chirildi`
    );
    db.save();

    realtimeHub.broadcast({
      type: 'games:images',
      gameImages: state.gameImages,
    });

    res.json({ ok: true, gameImages: state.gameImages });
  }
);

// 12. Xotira portali boshqaruvi (o'yinlar, rasmlar, texnik darslar va analitika)
const AdminMemoryGameIdSchema = z.enum([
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

adminRouter.get('/memory/games', requireAdminAuth(), (_req, res) => {
  const games = [...db.getState().memoryGames].sort((a, b) => a.sortOrder - b.sortOrder);
  res.json({ games });
});

adminRouter.put(
  '/memory/games/:id',
  requireAdminAuth(['owner', 'admin']),
  (req: AuthedRequest, res) => {
    const idParsed = AdminMemoryGameIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ error: "Noto'g'ri xotira o'yin ID" });
      return;
    }
    const schema = z.object({
      title: z.string().trim().min(2).max(60).optional(),
      shortDesc: z.string().trim().min(4).max(180).optional(),
      emoji: z.string().trim().min(1).max(12).optional(),
      sortOrder: z.number().int().min(1).max(100).optional(),
      active: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "O'yin ma'lumotlari noto'g'ri" });
      return;
    }
    const state = db.getState();
    const game = state.memoryGames.find((g) => g.id === idParsed.data);
    if (!game) {
      res.status(404).json({ error: "O'yin topilmadi" });
      return;
    }
    Object.assign(game, parsed.data);
    db.addAudit(
      req.auth!.sub,
      req.auth!.name || 'Admin',
      'MEMORY_GAME_UPDATE',
      'memoryGame',
      game.id,
      `${game.title} (${game.active ? 'faol' : 'yashirin'})`
    );
    db.save();
    realtimeHub.broadcast({ type: 'memory:catalog' });
    res.json({ game });
  }
);

adminRouter.post(
  '/memory/games/:id/image',
  requireAdminAuth(['owner', 'admin']),
  (req: AuthedRequest, res) => {
    const idParsed = AdminMemoryGameIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ error: "Noto'g'ri xotira o'yin ID" });
      return;
    }
    const schema = z.object({
      fileName: z.string().min(1).max(120).optional(),
      base64Data: z.string().min(16).max(8_000_000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Rasm ma'lumoti noto'g'ri" });
      return;
    }

    const base64Body = parsed.data.base64Data.includes(',')
      ? parsed.data.base64Data.split(',')[1]
      : parsed.data.base64Data;
    const buffer = Buffer.from(base64Body, 'base64');
    if (buffer.length < 32 || buffer.length > 4_000_000) {
      res.status(400).json({ error: 'Rasm hajmi 4 MB dan oshmasligi kerak' });
      return;
    }
    const detected = detectImageFile(buffer);
    if (!detected) {
      res.status(400).json({ error: 'Faqat PNG, JPG yoki WEBP rasm yuklang' });
      return;
    }

    const state = db.getState();
    const game = state.memoryGames.find((g) => g.id === idParsed.data);
    if (!game) {
      res.status(404).json({ error: "O'yin topilmadi" });
      return;
    }

    fs.mkdirSync(serverConfig.imagesDir, { recursive: true });
    const outName = `mem-${game.id}-${Date.now()}${detected.ext}`;
    const resolved = safeResolveWithin(serverConfig.imagesDir, outName);
    if (!resolved) {
      res.status(400).json({ error: 'Fayl nomi xato' });
      return;
    }

    if (game.coverImageUrl && game.coverImageUrl.startsWith('/api/media/images/')) {
      const oldResolved = safeResolveWithin(
        serverConfig.imagesDir,
        game.coverImageUrl.replace('/api/media/images/', '')
      );
      if (oldResolved && fs.existsSync(oldResolved)) {
        try {
          fs.unlinkSync(oldResolved);
        } catch {
          // ignore
        }
      }
    }

    fs.writeFileSync(resolved, buffer);
    game.coverImageUrl = `/api/media/images/${outName}`;

    db.addAudit(
      req.auth!.sub,
      req.auth!.name || 'Admin',
      'MEMORY_GAME_IMAGE',
      'memoryGame',
      game.id,
      `${game.title} rasmi yangilandi`
    );
    db.save();
    realtimeHub.broadcast({ type: 'memory:catalog' });
    res.json({ ok: true, game });
  }
);

adminRouter.delete(
  '/memory/games/:id/image',
  requireAdminAuth(['owner', 'admin']),
  (req: AuthedRequest, res) => {
    const idParsed = AdminMemoryGameIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ error: "Noto'g'ri xotira o'yin ID" });
      return;
    }
    const state = db.getState();
    const game = state.memoryGames.find((g) => g.id === idParsed.data);
    if (!game) {
      res.status(404).json({ error: "O'yin topilmadi" });
      return;
    }
    if (game.coverImageUrl && game.coverImageUrl.startsWith('/api/media/images/')) {
      const oldResolved = safeResolveWithin(
        serverConfig.imagesDir,
        game.coverImageUrl.replace('/api/media/images/', '')
      );
      if (oldResolved && fs.existsSync(oldResolved)) {
        try {
          fs.unlinkSync(oldResolved);
        } catch {
          // ignore
        }
      }
    }
    delete game.coverImageUrl;
    db.addAudit(
      req.auth!.sub,
      req.auth!.name || 'Admin',
      'MEMORY_GAME_IMAGE_DELETE',
      'memoryGame',
      game.id,
      `${game.title} rasmi o'chirildi`
    );
    db.save();
    realtimeHub.broadcast({ type: 'memory:catalog' });
    res.json({ ok: true, game });
  }
);

const MemoryQuizSchema = z.object({
  id: z.string().min(1).max(32),
  question: z.string().trim().min(3).max(240),
  options: z.array(z.string().trim().min(1).max(160)).min(2).max(5),
  correctIndex: z.number().int().min(0).max(4),
  explanation: z.string().trim().max(240).default(''),
});

adminRouter.get('/memory/lessons', requireAdminAuth(), (_req, res) => {
  const lessons = [...db.getState().memoryLessons].sort((a, b) => a.sortOrder - b.sortOrder);
  res.json({ lessons });
});

adminRouter.post(
  '/memory/lessons',
  requireAdminAuth(['owner', 'admin']),
  (req: AuthedRequest, res) => {
    const schema = z.object({
      title: z.string().trim().min(2).max(90),
      emoji: z.string().trim().min(1).max(12).default('🧠'),
      summary: z.string().trim().min(4).max(200),
      durationMin: z.number().int().min(1).max(30).default(4),
      sortOrder: z.number().int().min(1).max(100).default(20),
      published: z.boolean().default(true),
      contentMd: z.string().trim().min(10).max(8000),
      drillPrompt: z.string().trim().max(300).optional(),
      drillItems: z.array(z.string().trim().min(1).max(80)).max(6).optional(),
      quiz: z.array(MemoryQuizSchema).min(1).max(5).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Dars ma'lumotlari to'liq emas" });
      return;
    }

    const lesson = {
      id: `mem-lesson-${Date.now()}`,
      title: parsed.data.title,
      emoji: parsed.data.emoji,
      summary: parsed.data.summary,
      durationMin: parsed.data.durationMin,
      sortOrder: parsed.data.sortOrder,
      published: parsed.data.published,
      contentMd: parsed.data.contentMd,
      drill: {
        type: 'association' as const,
        prompt: parsed.data.drillPrompt || "Asosiy g'oyani o'z misolingiz bilan tasavvur qiling.",
        items: parsed.data.drillItems?.length
          ? parsed.data.drillItems
          : ['1. Tasavvur qiling', '2. Bog‘lang', '3. Eslang'],
        answerHint: 'Qisqa amaliy takrorlash natijani mustahkamlaydi.',
      },
      quiz: parsed.data.quiz?.length
        ? parsed.data.quiz
        : [
            {
              id: 'q1',
              question: `${parsed.data.title} texnikasining asosiy maqsadi nima?`,
              options: ['Xotirani kuchaytirish', 'Vaqtni behuda sarflash', 'Matnni o‘chirish'],
              correctIndex: 0,
              explanation: 'Ushbu texnika ma’lumotni samarali saqlash uchun xizmat qiladi.',
            },
          ],
      updatedAt: new Date().toISOString(),
    };

    db.getState().memoryLessons.push(lesson);
    db.addAudit(
      req.auth!.sub,
      req.auth!.name || 'Admin',
      'MEMORY_LESSON_CREATE',
      'memoryLesson',
      lesson.id,
      lesson.title
    );
    db.save();
    realtimeHub.broadcast({ type: 'memory:catalog' });
    res.json({ lesson });
  }
);

adminRouter.put(
  '/memory/lessons/:id',
  requireAdminAuth(['owner', 'admin']),
  (req: AuthedRequest, res) => {
    const schema = z.object({
      title: z.string().trim().min(2).max(90).optional(),
      emoji: z.string().trim().min(1).max(12).optional(),
      summary: z.string().trim().min(4).max(200).optional(),
      durationMin: z.number().int().min(1).max(30).optional(),
      sortOrder: z.number().int().min(1).max(100).optional(),
      published: z.boolean().optional(),
      contentMd: z.string().trim().min(10).max(8000).optional(),
      quiz: z.array(MemoryQuizSchema).min(1).max(5).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Dars ma'lumotlari noto'g'ri" });
      return;
    }

    const state = db.getState();
    const lesson = state.memoryLessons.find((l) => l.id === req.params.id);
    if (!lesson) {
      res.status(404).json({ error: 'Dars topilmadi' });
      return;
    }
    Object.assign(lesson, parsed.data, { updatedAt: new Date().toISOString() });
    db.addAudit(
      req.auth!.sub,
      req.auth!.name || 'Admin',
      'MEMORY_LESSON_UPDATE',
      'memoryLesson',
      lesson.id,
      lesson.title
    );
    db.save();
    realtimeHub.broadcast({ type: 'memory:catalog' });
    res.json({ lesson });
  }
);

adminRouter.delete(
  '/memory/lessons/:id',
  requireAdminAuth(['owner', 'admin']),
  (req: AuthedRequest, res) => {
    const state = db.getState();
    const exists = state.memoryLessons.some((l) => l.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'Dars topilmadi' });
      return;
    }
    state.memoryLessons = state.memoryLessons.filter((l) => l.id !== req.params.id);
    db.addAudit(
      req.auth!.sub,
      req.auth!.name || 'Admin',
      'MEMORY_LESSON_DELETE',
      'memoryLesson',
      req.params.id,
      "Xotira darsi o'chirildi"
    );
    db.save();
    realtimeHub.broadcast({ type: 'memory:catalog' });
    res.json({ ok: true });
  }
);

adminRouter.get('/memory/analytics', requireAdminAuth(), (_req, res) => {
  const state = db.getState();
  const totalRuns = state.memoryResults.length;
  const activePlayers = new Set(state.memoryResults.map((r) => r.userId)).size;
  const avgScore = totalRuns
    ? Math.round(state.memoryResults.reduce((s, r) => s + r.score, 0) / totalRuns)
    : 0;
  const avgAccuracy = totalRuns
    ? Math.round(state.memoryResults.reduce((s, r) => s + r.accuracy, 0) / totalRuns)
    : 0;

  const games = state.memoryGames.map((g) => {
    const runs = state.memoryResults.filter((r) => r.gameId === g.id);
    const played = runs.length;
    const wins = runs.filter((r) => r.won).length;
    return {
      id: g.id,
      title: g.title,
      emoji: g.emoji,
      active: g.active,
      played,
      winRate: played ? Math.round((wins / played) * 100) : 0,
      avgScore: played ? Math.round(runs.reduce((s, r) => s + r.score, 0) / played) : 0,
      avgAccuracy: played ? Math.round(runs.reduce((s, r) => s + r.accuracy, 0) / played) : 0,
    };
  });

  const diffDist = {
    easy: state.memoryResults.filter((r) => r.difficulty === 'easy').length,
    medium: state.memoryResults.filter((r) => r.difficulty === 'medium').length,
    hard: state.memoryResults.filter((r) => r.difficulty === 'hard').length,
  };

  res.json({
    summary: {
      totalRuns,
      activePlayers,
      avgScore,
      avgAccuracy,
      publishedLessons: state.memoryLessons.filter((l) => l.published).length,
    },
    games,
    diffDist,
    recentResults: state.memoryResults.slice(0, 15),
  });
});

export default adminRouter;
