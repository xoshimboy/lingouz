import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { serverConfig } from '../config.ts';
import { detectImageFile } from '../security.ts';

const TELEGRAM_API_BASE = 'https://api.telegram.org';
const REQUEST_TIMEOUT_MS = 4000;
const MAX_PHOTO_BYTES = 2_500_000;

interface UserProfilePhotos {
  total_count: number;
  photos: Array<Array<{ file_id: string; file_size?: number }>>;
}

interface TelegramFile {
  file_path?: string;
  file_size?: number;
}

interface ResolveTelegramAvatarOptions {
  photoUrl?: string;
  telegramUserId: string;
  botToken: string;
}

async function callBotApi<T>(
  botToken: string,
  method: string,
  params: Record<string, string>
): Promise<T | null> {
  const url = new URL(`${TELEGRAM_API_BASE}/bot${botToken}/${method}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  const res = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!res.ok) return null;
  const body = (await res.json()) as { ok: boolean; result?: T };
  return body.ok && body.result !== undefined ? body.result : null;
}

async function downloadTelegramFile(botToken: string, filePath: string): Promise<Buffer | null> {
  const res = await fetch(`${TELEGRAM_API_BASE}/file/bot${botToken}/${filePath}`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) return null;
  const buffer = Buffer.from(await res.arrayBuffer());
  return buffer.length > 0 && buffer.length <= MAX_PHOTO_BYTES ? buffer : null;
}

async function fetchProfilePhotoUrl(options: ResolveTelegramAvatarOptions): Promise<string | null> {
  const photos = await callBotApi<UserProfilePhotos>(options.botToken, 'getUserProfilePhotos', {
    user_id: options.telegramUserId,
    limit: '1',
  });
  const sizes = photos?.photos?.[0];
  const largest = sizes?.[sizes.length - 1];
  if (!largest) return null;

  const file = await callBotApi<TelegramFile>(options.botToken, 'getFile', {
    file_id: largest.file_id,
  });
  if (!file?.file_path) return null;

  const buffer = await downloadTelegramFile(options.botToken, file.file_path);
  if (!buffer) return null;
  const detected = detectImageFile(buffer);
  if (!detected) return null;

  const fingerprint = crypto
    .createHash('sha256')
    .update(largest.file_id)
    .digest('hex')
    .slice(0, 16);
  const fileName = `tg-${options.telegramUserId}-${fingerprint}${detected.ext}`;
  fs.mkdirSync(serverConfig.avatarsDir, { recursive: true });
  const target = path.join(serverConfig.avatarsDir, fileName);
  if (!fs.existsSync(target)) {
    fs.writeFileSync(target, buffer);
  }
  return `/api/media/avatars/${fileName}`;
}

/**
 * Returns the Telegram profile photo URL for a user. Prefers the photo_url from
 * the signed initData, and falls back to the Bot API profile photo when Telegram
 * does not include it (it is only present for some launch methods).
 */
export async function resolveTelegramAvatar(
  options: ResolveTelegramAvatarOptions
): Promise<string | null> {
  if (options.photoUrl) return options.photoUrl;
  if (!options.botToken) return null;
  try {
    return await fetchProfilePhotoUrl(options);
  } catch {
    return null;
  }
}
