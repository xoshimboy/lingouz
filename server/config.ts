import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: ['.env.development.local', '.env'] });

// Ephemeral per-process fallback only when JWT_SECRET env var is unset in dev preview
const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');

export const serverConfig = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  appUrl: process.env.APP_URL || process.env.WEBAPP_URL || 'https://lingouz-eta.vercel.app',
  jwtSecret: (process.env.JWT_SECRET || '').trim() || ephemeralJwtSecret,
  usingEphemeralJwt: !(process.env.JWT_SECRET || '').trim(),
  adminPasscode: (process.env.ADMIN_PASSCODE || '').trim(),
  botToken: (process.env.BOT_TOKEN || '').trim(),
  adminTelegramIds: (process.env.ADMIN_TELEGRAM_IDS || '7432319028')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  allowedOrigins: (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  ttsApiKey: (process.env.TTS_API_KEY || '').trim(),
  ttsBaseUrl: (process.env.TTS_BASE_URL || '').trim().replace(/\/+$/, ''),
  ttsVoice: (process.env.TTS_VOICE || 'kamronbek').trim() || 'kamronbek',
  dataDir: path.resolve(process.cwd(), '.data'),
  ttsCacheDir: path.resolve(process.cwd(), '.data', 'tts-cache'),
  customAudioDir: path.resolve(process.cwd(), '.data', 'custom-audio'),
  customMusicDir: path.resolve(process.cwd(), '.data', 'custom-music'),
  avatarsDir: path.resolve(process.cwd(), '.data', 'media', 'avatars'),
  imagesDir: path.resolve(process.cwd(), '.data', 'media', 'images'),
  publicMusicDir: path.resolve(process.cwd(), 'public', 'music'),
};
