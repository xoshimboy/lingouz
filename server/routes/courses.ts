import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.ts';
import { calculateLevel } from '../../src/lib/logic.ts';
import { requireUserAuth, type AuthedRequest } from './middleware.ts';
import type { CourseId } from '../../src/types/courses.ts';

const coursesRouter = Router();

const oembedCache = new Map<
  string,
  { title: string; authorName?: string; thumbnailUrl?: string; cachedAt: number }
>();

const VALID_VIDEO_ID_RE = /^[a-zA-Z0-9_-]{6,20}$/;

// Safe server-side YouTube oEmbed lookup with strict videoId validation and hardcoded host
coursesRouter.get('/oembed', async (req, res) => {
  const videoId = String(req.query.videoId || '').trim();
  if (!VALID_VIDEO_ID_RE.test(videoId)) {
    res.status(400).json({ error: "Video ID formati noto'g'ri" });
    return;
  }

  const cached = oembedCache.get(videoId);
  if (cached && Date.now() - cached.cachedAt < 24 * 3600_000) {
    res.json({ ok: true, videoId, ...cached });
    return;
  }

  try {
    const targetUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      `https://www.youtube.com/watch?v=${videoId}`
    )}&format=json`;
    const response = await fetch(targetUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      res.status(502).json({ error: "YouTube ma'lumotini olishda xatolik" });
      return;
    }
    const json = (await response.json()) as {
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
    };
    const entry = {
      title: String(json.title || ''),
      authorName: json.author_name ? String(json.author_name) : undefined,
      thumbnailUrl: json.thumbnail_url ? String(json.thumbnail_url) : undefined,
      cachedAt: Date.now(),
    };
    oembedCache.set(videoId, entry);
    res.json({ ok: true, videoId, ...entry });
  } catch {
    res.status(504).json({ error: 'YouTube oEmbed serveriga ulanib bo‘lmadi' });
  }
});

// Strict per-user course state (RLS equivalent: only returns authenticated user's records)
coursesRouter.get('/state', requireUserAuth, (req: AuthedRequest, res) => {
  const userId = req.auth!.sub;
  const state = db.getState();

  const progress = state.courseProgress.filter((p) => p.userId === userId);
  const attempts = state.courseTestAttempts
    .filter((a) => a.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  res.json({ progress, attempts });
});

const ProgressSchema = z.object({
  courseId: z.enum(['ingliz-tili', 'capcut', 'mobilografiya', 'kompyuter']),
  lessonId: z.string().trim().min(1).max(16),
  watched: z.boolean().optional(),
  vocabKnown: z.array(z.string().max(120)).max(100).optional(),
  vocabUnknown: z.array(z.string().max(120)).max(100).optional(),
});

coursesRouter.post('/progress', requireUserAuth, (req: AuthedRequest, res) => {
  const parsed = ProgressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dars holati ma'lumotlari noto'g'ri" });
    return;
  }

  const userId = req.auth!.sub;
  const state = db.getState();
  const { courseId, lessonId, watched, vocabKnown, vocabUnknown } = parsed.data;
  const now = new Date().toISOString();

  let record = state.courseProgress.find(
    (p) => p.userId === userId && p.courseId === courseId && p.lessonId === lessonId
  );

  if (!record) {
    record = {
      id: `cp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      courseId: courseId as CourseId,
      lessonId,
      watched: Boolean(watched),
      vocabKnown: vocabKnown || [],
      vocabUnknown: vocabUnknown || [],
      updatedAt: now,
    };
    state.courseProgress.push(record);
  } else {
    if (watched !== undefined) record.watched = watched;
    if (vocabKnown !== undefined) record.vocabKnown = vocabKnown;
    if (vocabUnknown !== undefined) record.vocabUnknown = vocabUnknown;
    record.updatedAt = now;
  }

  db.save();
  res.json({ progress: record });
});

const AttemptSchema = z.object({
  courseId: z.enum(['ingliz-tili', 'capcut', 'mobilografiya', 'kompyuter']),
  lessonId: z.string().trim().min(1).max(16),
  score: z.number().int().min(0).max(100),
  topicWrong: z.array(z.string().max(320)).max(30),
  vocabWrong: z.array(z.string().max(240)).max(30),
});

coursesRouter.post('/attempt', requireUserAuth, (req: AuthedRequest, res) => {
  const parsed = AttemptSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Test natijasi ma'lumotlari noto'g'ri" });
    return;
  }

  const userId = req.auth!.sub;
  const state = db.getState();
  const { courseId, lessonId, score, topicWrong, vocabWrong } = parsed.data;
  const passed = score >= 70;
  const now = new Date().toISOString();

  const previouslyPassed = state.courseTestAttempts.some(
    (a) =>
      a.userId === userId &&
      a.courseId === courseId &&
      a.lessonId === lessonId &&
      a.score >= 70
  );

  const attempt = {
    id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    courseId: courseId as CourseId,
    lessonId,
    score,
    topicWrong,
    vocabWrong,
    createdAt: now,
  };

  state.courseTestAttempts.unshift(attempt);
  // Keep up to 1500 attempts per user to avoid unbounded growth
  let userAttemptCount = 0;
  state.courseTestAttempts = state.courseTestAttempts.filter((a) => {
    if (a.userId !== userId) return true;
    userAttemptCount += 1;
    return userAttemptCount <= 1500;
  });

  // Ensure lesson is marked watched when test is attempted
  let prog = state.courseProgress.find(
    (p) => p.userId === userId && p.courseId === courseId && p.lessonId === lessonId
  );
  if (!prog) {
    prog = {
      id: `cp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      courseId: courseId as CourseId,
      lessonId,
      watched: true,
      vocabKnown: [],
      vocabUnknown: [],
      updatedAt: now,
    };
    state.courseProgress.push(prog);
  } else {
    prog.watched = true;
    prog.updatedAt = now;
  }

  const user = state.users.find((u) => u.id === userId);
  if (user) {
    const passedKeys = new Set(
      state.courseTestAttempts
        .filter((a) => a.userId === userId && a.score >= 70)
        .map((a) => `${a.courseId}:${a.lessonId}`)
    );
    user.lessonsCompleted = Math.max(user.lessonsCompleted, passedKeys.size);
    if (passed) {
      const xpGain = previouslyPassed ? 10 : 30;
      const coinGain = previouslyPassed ? 2 : 10;
      user.xp += xpGain;
      user.coins += coinGain;
      user.level = calculateLevel(user.xp).level;
    }
    user.lastActiveAt = now;
  }

  db.save();
  res.json({ attempt, passed });
});

export default coursesRouter;
