import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { db } from '../db.ts';
import { createRateLimiter } from '../security.ts';
import { validateLeadPayload } from '../../src/lib/onboarding.ts';

const leadsRouter = Router();

const burstLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  maxRequests: 25,
});

// Track accepted lead submissions per IP/device key: max 3 per hour
const submissionBuckets = new Map<string, number[]>();
const SUBMISSION_WINDOW_MS = 60 * 60 * 1000;
const MAX_SUBMISSIONS_PER_HOUR = 3;

function checkLeadQuota(key: string): boolean {
  const now = Date.now();
  const cutoff = now - SUBMISSION_WINDOW_MS;
  const recent = (submissionBuckets.get(key) || []).filter((ts) => ts > cutoff);
  if (recent.length >= MAX_SUBMISSIONS_PER_HOUR) {
    submissionBuckets.set(key, recent);
    return false;
  }
  recent.push(now);
  submissionBuckets.set(key, recent);
  return true;
}

leadsRouter.post('/', burstLimiter, (req: Request, res: Response) => {
  const body = (req.body || {}) as Record<string, unknown>;

  // Silent honeypot trap for automated spam bots
  const hp = typeof body.honeypot === 'string' ? body.honeypot.trim() : '';
  const hpAlt = typeof body.website === 'string' ? body.website.trim() : '';
  if (hp.length > 0 || hpAlt.length > 0) {
    res.status(201).json({ ok: true, accepted: true });
    return;
  }

  const parsed = validateLeadPayload(body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  const deviceHeader = String(req.headers['x-device-id'] || '').trim().slice(0, 64);
  const quotaKey = `${req.ip || 'unknown'}:${deviceHeader || 'anon'}`;
  if (!checkLeadQuota(quotaKey)) {
    res.status(429).json({
      error: "Soatiga ko'pi bilan 3 ta ariza yuborish mumkin. Birozdan so'ng qayta urinib ko'ring.",
    });
    return;
  }

  const state = db.getState();
  const nowIso = new Date().toISOString();
  const existing = state.leads.find((l) => l.phone === parsed.data.phone);

  if (existing) {
    if (parsed.data.name) {
      existing.name = parsed.data.name;
    }
    existing.interested_courses = Array.from(
      new Set([...existing.interested_courses, ...parsed.data.interested_courses])
    ).slice(0, 10);
    existing.interested_topics = Array.from(
      new Set([...existing.interested_topics, ...parsed.data.interested_topics])
    ).slice(0, 30);
    existing.consent = true;
    existing.updated_at = nowIso;
    if (existing.status === 'rad etilgan') {
      existing.status = 'yangi';
    }
    db.save();
    res.status(200).json({ ok: true, updated: true });
    return;
  }

  state.leads.unshift({
    id: `lead-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    name: parsed.data.name,
    phone: parsed.data.phone,
    interested_courses: parsed.data.interested_courses,
    interested_topics: parsed.data.interested_topics,
    consent: true,
    created_at: nowIso,
    updated_at: nowIso,
    status: 'yangi',
    note: '',
  });

  db.save();
  res.status(201).json({ ok: true, created: true });
});

export default leadsRouter;
