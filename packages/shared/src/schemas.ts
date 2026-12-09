import { z } from 'zod';

export const GameFinishPayloadSchema = z.object({
  sessionToken: z.string().min(10),
  gameId: z.enum([
    'memory-match',
    'speed-quiz',
    'listening-dictation',
    'word-scramble',
    'sentence-builder',
    'pronunciation-coach',
    'true-false-blitz',
  ]),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  isDailyBonus: z.boolean().default(false),
  score: z.number().int().min(0).max(50000),
  correctCount: z.number().int().min(0).max(200),
  totalCount: z.number().int().min(1).max(200),
  heartsLeft: z.number().int().min(0).max(10),
  durationSec: z.number().int().min(2).max(3600),
  idempotencyKey: z.string().min(4).max(100),
});

export const TtsRequestSchema = z.object({
  text: z.string().trim().min(1).max(220),
  voice: z.string().max(40).optional(),
  key: z.string().max(40).optional(),
});
