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

export function sanitizeHttpsAvatarUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function parseMiniAppTelegramUser(
  initData?: string,
  fallbackUser?: unknown
): { user: TelegramInitDataUser; startParam?: string } | null {
  let rawUser: unknown = null;
  let startParam: string | undefined;

  if (typeof initData === 'string' && initData.trim()) {
    try {
      const params = new URLSearchParams(initData);
      startParam = params.get('start_param') || undefined;
      const userJson = params.get('user');
      if (userJson) {
        rawUser = JSON.parse(userJson);
      }
    } catch {
      rawUser = null;
    }
  }

  if (!rawUser && fallbackUser && typeof fallbackUser === 'object') {
    rawUser = fallbackUser;
  }

  if (!rawUser || typeof rawUser !== 'object') return null;
  const obj = rawUser as Record<string, unknown>;
  const idNum =
    typeof obj.id === 'number' && Number.isFinite(obj.id) && obj.id > 0
      ? Math.trunc(obj.id)
      : typeof obj.id === 'string' && /^\d{1,20}$/.test(obj.id.trim())
      ? Number(obj.id.trim())
      : 0;
  if (!idNum) return null;

  const firstName =
    typeof obj.first_name === 'string' ? obj.first_name.trim().slice(0, 64) : '';
  const lastName =
    typeof obj.last_name === 'string' ? obj.last_name.trim().slice(0, 64) : '';
  const username =
    typeof obj.username === 'string' ? obj.username.trim().slice(0, 40) : '';
  const safePhoto = sanitizeHttpsAvatarUrl(obj.photo_url);

  return {
    user: {
      id: idNum,
      first_name: firstName || username || 'Talaba',
      last_name: lastName || undefined,
      username: username || undefined,
      photo_url: safePhoto,
    },
    startParam,
  };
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

export function detectImageFile(
  buffer: Buffer
): { ext: '.png' | '.jpg' | '.webp'; mime: string } | null {
  if (!buffer || buffer.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ext: '.png', mime: 'image/png' };
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

export function detectAudioFile(
  buffer: Buffer,
  fileName: string
): { ext: '.mp3' | '.wav' | '.ogg' | '.m4a'; mime: string } | null {
  if (!buffer || buffer.length < 12) return null;
  const lower = fileName.toLowerCase();

  // WAV: RIFF....WAVE
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WAVE'
  ) {
    return { ext: '.wav', mime: 'audio/wav' };
  }
  // OGG: OggS
  if (buffer.subarray(0, 4).toString('ascii') === 'OggS') {
    return { ext: '.ogg', mime: 'audio/ogg' };
  }
  // MP3: ID3 tag or MPEG audio frame sync (FF Ex / FF Fx)
  if (
    buffer.subarray(0, 3).toString('ascii') === 'ID3' ||
    (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0)
  ) {
    return { ext: '.mp3', mime: 'audio/mpeg' };
  }
  // M4A / MP4 audio: ....ftyp
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    return { ext: '.m4a', mime: 'audio/mp4' };
  }
  // Fallback for valid MP3 without ID3 header starting with zero padding
  if (lower.endsWith('.mp3')) {
    const scanLimit = Math.min(buffer.length - 1, 2048);
    for (let i = 0; i < scanLimit; i++) {
      if (buffer[i] === 0xff && (buffer[i + 1] & 0xe0) === 0xe0) {
        return { ext: '.mp3', mime: 'audio/mpeg' };
      }
    }
  }
  return null;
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
