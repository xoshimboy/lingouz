import { Bot } from 'grammy';
import type { User } from 'grammy/types';
import pino from 'pino';
import { serverConfig } from '../config.ts';
import { db } from '../db.ts';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

const REPLIES = {
  welcome: (name: string, count: number) =>
    `Assalomu alaykum, ${name}! LingoUZ botiga xush kelibsiz.\nBotga kirgan foydalanuvchilar soni: ${count}`,
  count: (count: number) => `Botga kirgan foydalanuvchilar soni: ${count}`,
  fallback: (count: number) =>
    `Xabaringiz qabul qilindi.\nBotga kirgan foydalanuvchilar soni: ${count}`,
};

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

    if (command === '/start') {
      await ctx.reply(REPLIES.welcome(ctx.from.first_name, totalCount));
      return;
    }
    if (command === '/stats' || command === '/count') {
      await ctx.reply(REPLIES.count(totalCount));
      return;
    }
    await ctx.reply(REPLIES.fallback(totalCount));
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
