import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: ['.env.development.local', '.env'] });

// Ephemeral per-process fallback only when JWT_SECRET env var is unset in dev preview
const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');

export const serverConfig = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  appUrl: process.env.APP_URL || process.env.WEBAPP_URL || 'http://localhost:3000',
  botToken: (process.env.BOT_TOKEN || '').trim(),
  botWebhookSecret: (process.env.BOT_WEBHOOK_SECRET || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim() || ephemeralJwtSecret,
  usingEphemeralJwt: !(process.env.JWT_SECRET || '').trim(),
  adminTelegramIds: (process.env.ADMIN_TELEGRAM_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  adminPasscode: (process.env.ADMIN_PASSCODE || '').trim(),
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
  botRuntimeFile: path.resolve(process.cwd(), '.data', 'bot-runtime.json'),
  publicMusicDir: path.resolve(process.cwd(), 'public', 'music'),
};
