import { Bot, InlineKeyboard } from 'grammy';
import type { User } from 'grammy/types';
import pino from 'pino';
import { serverConfig } from '../config.ts';
import { db } from '../db.ts';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

const MINI_APP_BUTTON_TEXT = 'LingoUZ ni ochish';
const MINI_APP_MENU_TEXT = 'LingoUZ';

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
};

function miniAppUrl(): string | null {
  const url = serverConfig.appUrl;
  return url.startsWith('https://') ? url : null;
}

function miniAppKeyboard(): InlineKeyboard | undefined {
  const url = miniAppUrl();
  return url ? new InlineKeyboard().webApp(MINI_APP_BUTTON_TEXT, url) : undefined;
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

function recordBotUser(from: User): number {
  const state = db.getState();
  const telegramId = String(from.id);
  const now = new Date().toISOString();
  const existing = state.botUsers.find((u) => u.telegramId === telegramId);

  if (existing) {
    existing.username = from.username;
    existing.firstName = from.first_name;
    existing.lastSeenAt = now;
  } else {
    state.botUsers.push({
      telegramId,
      username: from.username,
      firstName: from.first_name,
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

    const totalCount = recordBotUser(ctx.from);
    const command = ctx.message.text?.trim().split(/[\s@]/, 1)[0].toLowerCase();

    const replyMarkup = miniAppKeyboard();

    if (command === '/start') {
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
