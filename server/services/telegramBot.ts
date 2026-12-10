import fs from 'node:fs';
import path from 'node:path';
import { Bot, InlineKeyboard } from 'grammy';
import type { User } from 'grammy/types';
import pino from 'pino';
import { serverConfig } from '../config.ts';
import { db } from '../db.ts';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

const MINI_APP_BUTTON_TEXT = 'LingoUZ ni ochish';
const MINI_APP_MENU_TEXT = 'LingoUZ';
const ADMIN_PANEL_BUTTON_TEXT = 'Admin panelni ochish';
const MAX_PROFILE_PHOTO_BYTES = 2_000_000;

const REPLIES = {
  welcome: (name: string, count: number) =>
    [
      `Assalomu alaykum, ${name}!`,
      '',
      'LingoUZ ga xush kelibsiz — ingliz tilini kundalik, qiziqarli va qulay tarzda o‘rganing.',
      '',
      '• Kundalik darslar va so‘z yodlash',
      '• Talaffuz va tinglash mashqlari',
      '• Maqsadlar, seriyalar va yutuqlar',
      '',
      `Hozir botimizda ${count} ta o‘quvchi bor. Siz ham ularning biri bo‘ldingiz!`,
      '',
      'Boshlash uchun pastdagi tugmani bosing.',
    ].join('\n'),
  count: (count: number) => `LingoUZ botida hozir ${count} ta o‘quvchi bor.`,
  fallback: (count: number) =>
    [
      'Xabaringiz qabul qilindi.',
      'Ilovani ochish uchun pastdagi tugmani bosing yoki /start buyrug‘ini yuboring.',
      '',
      `Botimizda ${count} ta o‘quvchi bor.`,
    ].join('\n'),
  adminPanelReady: 'Admin panel tayyor. Ochish uchun tugmani bosing.',
  adminPanelNeedsHttps: 'Admin panel uchun APP_URL https bo‘lishi kerak.',
};

function miniAppUrl(): string | null {
  const url = serverConfig.appUrl;
  return url.startsWith('https://') ? url : null;
}

function adminPanelUrl(): string | null {
  const url = miniAppUrl();
  return url ? `${url.replace(/\/+$/, '')}/admin` : null;
}

function miniAppKeyboard(): InlineKeyboard | undefined {
  const url = miniAppUrl();
  return url ? new InlineKeyboard().webApp(MINI_APP_BUTTON_TEXT, url) : undefined;
}

function isAdminTelegramUser(userId: number): boolean {
  return serverConfig.adminTelegramIds.includes(String(userId));
}

async function setMiniAppMenuButton(bot: Bot): Promise<void> {
  const url = miniAppUrl();
  if (!url) {
    logger.warn('APP_URL https emas, Mini App tugmasi sozlanmadi');
    return;
  }
  await bot.api.setChatMenuButton({
    menu_button: { type: 'web_app', text: MINI_APP_MENU_TEXT, web_app: { url } },
  });
}

async function downloadProfilePhoto(bot: Bot, userId: number): Promise<string | undefined> {
  const { photos } = await bot.api.getUserProfilePhotos(userId, { limit: 1 });
  const sizes = photos[0];
  if (!sizes || sizes.length === 0) return undefined;

  const largest = sizes[sizes.length - 1];
  const file = await bot.api.getFile(largest.file_id);
  if (!file.file_path) return undefined;

  const response = await fetch(
    `https://api.telegram.org/file/bot${serverConfig.botToken}/${file.file_path}`
  );
  if (!response.ok) return undefined;

  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length === 0 || buffer.length > MAX_PROFILE_PHOTO_BYTES) return undefined;

  fs.mkdirSync(serverConfig.avatarsDir, { recursive: true });
  const fileName = `tg-${userId}.jpg`;
  fs.writeFileSync(path.join(serverConfig.avatarsDir, fileName), buffer);
  return `/api/media/avatars/${fileName}?v=${Date.now()}`;
}

async function recordBotUser(bot: Bot, from: User, refreshPhoto: boolean): Promise<number> {
  const state = db.getState();
  const telegramId = String(from.id);
  const existing = state.botUsers.find((u) => u.telegramId === telegramId);

  let photoUrl: string | undefined;
  if (refreshPhoto || !existing?.photoUrl) {
    try {
      photoUrl = await downloadProfilePhoto(bot, from.id);
    } catch (error) {
      logger.warn({ err: String(error), telegramId }, 'Telegram profil rasmini olib bo‘lmadi');
    }
  }

  const now = new Date().toISOString();
  const current = state.botUsers.find((u) => u.telegramId === telegramId);

  if (current) {
    current.username = from.username;
    current.firstName = from.first_name;
    current.lastName = from.last_name;
    current.lastSeenAt = now;
    current.photoUrl = photoUrl ?? current.photoUrl;
  } else {
    state.botUsers.push({
      telegramId,
      username: from.username,
      firstName: from.first_name,
      lastName: from.last_name,
      photoUrl,
      joinedAt: now,
      lastSeenAt: now,
    });
  }
  db.save();

  return state.botUsers.length;
}

function createTelegramBot(token: string): Bot {
  const bot = new Bot(token);

  bot.chatType('private').on('message', async (ctx) => {
    if (!ctx.from) return;

    const command = ctx.message.text?.trim().split(/[\s@]/, 1)[0].toLowerCase();
    const isStart = command === '/start';

    if (command === '/panel') {
      if (!isAdminTelegramUser(ctx.from.id)) return;
      const panelUrl = adminPanelUrl();
      if (!panelUrl) {
        await ctx.reply(REPLIES.adminPanelNeedsHttps);
        return;
      }
      await ctx.reply(REPLIES.adminPanelReady, {
        reply_markup: new InlineKeyboard().webApp(ADMIN_PANEL_BUTTON_TEXT, panelUrl),
      });
      return;
    }

    const totalCount = await recordBotUser(bot, ctx.from, isStart);
    const replyMarkup = miniAppKeyboard();

    if (isStart) {
      await ctx.reply(REPLIES.welcome(ctx.from.first_name, totalCount), { reply_markup: replyMarkup });
      return;
    }
    if (command === '/stats' || command === '/count') {
      await ctx.reply(REPLIES.count(totalCount), { reply_markup: replyMarkup });
      return;
    }
    await ctx.reply(REPLIES.fallback(totalCount), { reply_markup: replyMarkup });
  });

  return bot;
}

// Long polling is used, so the bot works inside the existing Express server without a public webhook URL.
export function startTelegramBot(): Bot | null {
  const token = serverConfig.botToken;
  if (!token) {
    logger.warn("BOT_TOKEN topilmadi, Telegram bot ishga tushirilmadi");
    return null;
  }

  const bot = createTelegramBot(token);

  bot.catch((err) => {
    logger.error({ err: String(err.error) }, 'Telegram bot xatosi');
  });

  bot.api
    .deleteWebhook()
    .then(() =>
      setMiniAppMenuButton(bot).catch((error: unknown) => {
        logger.warn({ err: String(error) }, 'Mini App menyu tugmasini sozlab bo‘lmadi');
      })
    )
    .then(() =>
      bot.start({
        allowed_updates: ['message'],
        onStart: (me) => logger.info({ username: me.username }, 'Telegram bot ishga tushdi'),
      })
    )
    .catch((error: unknown) => {
      logger.error(
        { err: String(error) },
        "Telegram bot ishga tushmadi: BOT_TOKEN noto'g'ri yoki Telegram bilan ulanish yo'q"
      );
    });

  return bot;
}
