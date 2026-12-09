import crypto from 'node:crypto';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';

export interface TelegramInitDataUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  language_code?: string;
}

export interface VerifiedTelegramInitData {
  user: TelegramInitDataUser;
  authDate: number;
  startParam?: string;
}

export function verifyTelegramInitData(
  initData: string,
  botToken: string,
  maxAgeSeconds = 86400
): VerifiedTelegramInitData | null {
  if (!initData || !botToken) return null;
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;

    const pairs: string[] = [];
    params.forEach((value, key) => {
      if (key !== 'hash') {
        pairs.push(`${key}=${value}`);
      }
    });
    pairs.sort();
    const dataCheckString = pairs.join('\n');

    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(botToken)
      .digest();
    const computedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    const a = Buffer.from(computedHash, 'hex');
    const b = Buffer.from(hash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const authDate = Number(params.get('auth_date') || '0');
    const nowSec = Math.floor(Date.now() / 1000);
    if (!authDate || nowSec - authDate > maxAgeSeconds || authDate > nowSec + 300) {
      return null;
    }

    const rawUser = params.get('user');
    if (!rawUser) return null;
    const parsedUser = JSON.parse(rawUser) as TelegramInitDataUser;
    if (!parsedUser || typeof parsedUser.id !== 'number') {
      return null;
    }

    return {
      user: parsedUser,
      authDate,
      startParam: params.get('start_param') || undefined,
    };
  } catch {
    return null;
  }
}

export interface JwtPayloadBase {
  sub: string;
  kind: 'user' | 'admin';
  role?: 'owner' | 'admin' | 'moderator';
  name?: string;
  iat: number;
  exp: number;
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function fromBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

export function signJwt(
  payload: Omit<JwtPayloadBase, 'iat' | 'exp'>,
  secret: string,
  ttlSeconds = 3600
): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: JwtPayloadBase = {
    ...payload,
    iat: now,
    exp: now + ttlSeconds,
  };
  const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = toBase64Url(JSON.stringify(fullPayload));
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${header}.${body}`)
    .digest();
  return `${header}.${body}.${toBase64Url(sig)}`;
}

export function verifyJwt(token: string, secret: string): JwtPayloadBase | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(`${header}.${body}`)
      .digest();
    const actualSig = fromBase64Url(sig);
    if (expectedSig.length !== actualSig.length || !crypto.timingSafeEqual(expectedSig, actualSig)) {
      return null;
    }
    const payload = JSON.parse(fromBase64Url(body).toString('utf8')) as JwtPayloadBase;
    const now = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < now) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscode(passcode: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function safeResolveWithin(baseDir: string, unsafeFileName: string): string | null {
  const cleaned = path.basename(unsafeFileName);
  const resolved = path.resolve(baseDir, cleaned);
  const rel = path.relative(baseDir, resolved);
  if (rel.startsWith('..') || path.isAbsolute(rel) || rel === '') {
    return null;
  }
  return resolved;
}

export function createRateLimiter(options: { windowMs: number; maxRequests: number }) {
  const buckets = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const existing = (buckets.get(key) || []).filter((ts) => ts > cutoff);
    if (existing.length >= options.maxRequests) {
      res.status(429).json({
        error: "Juda ko'p so'rov yuborildi. Biroz kutib qayta urinib ko'ring.",
      });
      return;
    }
    existing.push(now);
    buckets.set(key, existing);
    next();
  };
}
