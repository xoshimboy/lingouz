import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.ts';
import { createRateLimiter } from '../security.ts';
import { ttsService } from '../services/tts.ts';
import { requireUserAuth } from './middleware.ts';

const ttsRouter = Router();

const ttsLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 40 });

const PostTtsSchema = z.object({
  text: z.string().min(1).max(220),
  key: z.string().max(40).optional(),
  voice: z.string().max(40).optional(),
});

// Non-sensitive sound phrase & volume configuration for SoundManager
ttsRouter.get('/assets', (_req, res) => {
  const state = db.getState();
  res.json({
    assets: state.soundAssets,
    ttsConfigured: ttsService.isConfigured(),
  });
});

ttsRouter.get('/cached/:file', (req, res) => {
  const buf = ttsService.getCachedFile(req.params.file);
  if (!buf) {
    res.status(404).end();
    return;
  }
  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Cache-Control', 'public, max-age=604800');
  res.send(buf);
});

ttsRouter.get('/custom/:file', (req, res) => {
  const found = ttsService.getCustomAudio(req.params.file);
  if (!found) {
    res.status(404).end();
    return;
  }
  res.setHeader('Content-Type', found.contentType);
  res.setHeader('Cache-Control', 'public, max-age=604800');
  res.send(found.buffer);
});

ttsRouter.get('/', requireUserAuth, ttsLimiter, async (req, res) => {
  const key = typeof req.query.key === 'string' ? req.query.key : undefined;
  const rawText = typeof req.query.text === 'string' ? req.query.text.trim() : '';
  const asset = key ? db.getState().soundAssets.find((a) => a.key === key) : undefined;
  const text = rawText || asset?.text || '';
  if (!text || text.length > 220) {
    res.status(400).json({ error: 'Matn uzunligi yaroqsiz' });
    return;
  }

  const out = await ttsService.getOrSynthesize({
    text,
    eventKey: key,
    voice: asset?.voice,
  });
  if (!out) {
    // Unconfigured external TTS -> graceful 204 so client falls back silently to Web Audio synth
    res.status(204).end();
    return;
  }

  res.setHeader('Content-Type', out.contentType);
  res.setHeader('Cache-Control', 'public, max-age=604800');
  res.send(out.audioBuffer);
});

ttsRouter.post('/', requireUserAuth, ttsLimiter, async (req, res) => {
  const parsed = PostTtsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Matn 1–220 belgi orasida bo‘lishi kerak' });
    return;
  }

  const out = await ttsService.getOrSynthesize({
    text: parsed.data.text,
    eventKey: parsed.data.key,
    voice: parsed.data.voice,
  });
  if (!out) {
    res.status(204).end();
    return;
  }

  res.setHeader('Content-Type', out.contentType);
  res.setHeader('Cache-Control', 'public, max-age=604800');
  res.send(out.audioBuffer);
});

export default ttsRouter;
