import { Bot, InlineKeyboard, webhookCallback } from 'grammy';
import type { Request, Response } from 'express';
import { serverConfig } from '../config.ts';
import { computeLeaderboardRanks, db } from '../db.ts';
import { getTashkentWeekInfo } from '../../src/lib/winter.ts';

function escapeHtml(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isTelegramAdmin(telegramId: string): boolean {
  if (!telegramId) return false;
  if (serverConfig.adminTelegramIds.includes(telegramId)) return true;
  const state = db.getState();
  return state.adminUsers.some((a) => a.telegramId === telegramId);
}

class TelegramBotManager {
  private bot: Bot | null = null;
  private startedPolling = false;
  private botUsername: string | null = null;
  private lastError: string | null = null;

  public init(): void {
    if (!serverConfig.botToken) {
      return;
    }

    const bot = new Bot(serverConfig.botToken);
    this.bot = bot;

    // Register interactive command menu cleanly
    bot.api
      .setMyCommands([
        { command: 'start', description: "Boshlash va o'quv platformasini ochish" },
        { command: 'kurslar', description: '4 ta video kurs va 190 dars' },
        { command: 'top', description: 'Haftalik Top 10 reyting' },
        { command: 'statistika', description: "Shaxsiy o'quv statistikasi" },
        { command: 'kunlik', description: 'Kunlik topshiriq va maqsad' },
        { command: 'id', description: "Telegram User ID ni ko'rish" },
        { command: 'admin', description: 'Admin panelga kirish (adminlar uchun)' },
        { command: 'yordam', description: "Qo'llanma va buyruqlar" },
      ])
      .catch(() => {});

    bot.api
      .getMe()
      .then((me) => {
        this.botUsername = me.username || null;
      })
      .catch(() => {});

    const buildCoursesKeyboard = () =>
      new InlineKeyboard()
        .webApp('🇬🇧 Ingliz tili (101 dars)', `${serverConfig.appUrl}/kurs/ingliz-tili`)
        .row()
        .webApp('🎬 CapCut montaj (39 dars)', `${serverConfig.appUrl}/kurs/capcut`)
        .row()
        .webApp('📱 Mobilografiya (22 dars)', `${serverConfig.appUrl}/kurs/mobilografiya`)
        .row()
        .webApp('💻 Kompyuter savodxonligi (29 dars)', `${serverConfig.appUrl}/kurs/kompyuter`)
        .row()
        .webApp('📊 Statistika va Zaif joylar', `${serverConfig.appUrl}/statistika`);

    bot.command('start', async (ctx) => {
      const payload = typeof ctx.match === 'string' ? ctx.match.trim() : '';
      const webAppUrl = payload
        ? `${serverConfig.appUrl}?startapp=${encodeURIComponent(payload)}`
        : serverConfig.appUrl;

      const tgId = ctx.from?.id ? String(ctx.from.id) : '';
      const firstName = escapeHtml(ctx.from?.first_name || "do'st");

      const keyboard = new InlineKeyboard()
        .webApp("Platformani ochish 🚀", webAppUrl)
        .webApp('📚 4 ta Kurs', `${serverConfig.appUrl}/kurslar`)
        .row()
        .text('🏆 Top 10', 'top_weekly')
        .text('📊 Natijam', 'my_stats')
        .row()
        .text("🎁 Do'stlarni taklif", 'invite_link');

      if (tgId && isTelegramAdmin(tgId)) {
        keyboard.row().webApp('🛡️ Admin Panel', `${serverConfig.appUrl}/admin?uid=${encodeURIComponent(tgId)}`);
      }

      await ctx.reply(
        `Assalomu alaykum, <b>${firstName}</b>! ❄️\n\n` +
          `<b>LingoUZ Ta'lim Platformasi</b>ga xush kelibsiz:\n` +
          `• 4 ta to'liq video kurs (190+ dars), konspekt, flesh-lug'at va 20 savolli testlar\n` +
          `• 7 ta ingliz tili o'yini va +10% Qishki XP bonusi\n` +
          `• Sizning ID: <code>${escapeHtml(tgId || 'nomalum')}</code>`,
        { parse_mode: 'HTML', reply_markup: keyboard }
      );
    });

    bot.command('kurslar', async (ctx) => {
      await ctx.reply(
        `📚 <b>Ta'lim platformasi — 4 ta kurs:</b>\n\n` +
          `1. <b>Ingliz tili (0 dan)</b> — 100 dars + Kirish\n` +
          `2. <b>CapCut video montaj</b> — 39 dars\n` +
          `3. <b>Mobilografiya</b> — 22 dars\n` +
          `4. <b>Kompyuter savodxonligi</b> — 29 dars\n\n` +
          `Quyidagi tugma orqali kerakli kursni tanlang:`,
        { parse_mode: 'HTML', reply_markup: buildCoursesKeyboard() }
      );
    });

    const formatTopReply = () => {
      const weekKey = getTashkentWeekInfo().weekStartKey;
      const state = db.getState();
      const { entries } = computeLeaderboardRanks(
        state.weeklyScores,
        state.users,
        weekKey,
        undefined,
        10
      );

      if (entries.length === 0) {
        return "🏆 Hozircha haftalik reyting bo'sh.";
      }

      const medals = ['🥇', '🥈', '🥉'];
      const lines = entries.map((e, i) => {
        const prefix = medals[i] || `${i + 1}.`;
        return `${prefix} <b>${escapeHtml(e.name)}</b> — <code>${e.weeklyXp} XP</code> (${escapeHtml(e.level)})`;
      });
      return `🏆 <b>Haftalik Top 10 (${escapeHtml(weekKey)}):</b>\n\n${lines.join('\n')}`;
    };

    bot.command('top', async (ctx) => {
      const keyboard = new InlineKeyboard().webApp('Reytingni ochish 🏆', serverConfig.appUrl);
      await ctx.reply(formatTopReply(), { parse_mode: 'HTML', reply_markup: keyboard });
    });

    const formatUserStatsReply = (tgId: string, fallbackName: string) => {
      const state = db.getState();
      const user = state.users.find((u) => u.telegramId === tgId);
      if (!user) {
        return (
          `👋 Salom, <b>${escapeHtml(fallbackName)}</b>!\n\n` +
          `Hali platformaga kirmagansiz. Pastdagi tugma orqali Mini App ni oching — natijalaringiz shu yerda ko'rinadi.`
        );
      }
      const userAttempts = state.courseTestAttempts.filter((a) => a.userId === user.id);
      const passedCount = new Set(
        userAttempts.filter((a) => a.score >= 70).map((a) => `${a.courseId}:${a.lessonId}`)
      ).size;

      return (
        `📊 <b>${escapeHtml(user.name)} — Shaxsiy statistika</b>\n\n` +
        `🆔 User ID: <code>${escapeHtml(user.telegramId)}</code>\n` +
        `🎓 Daraja: <b>${escapeHtml(user.level)}</b>\n` +
        `⚡ Jami XP: <code>${user.xp} XP</code>\n` +
        `🔥 Seriya: <b>${user.streak} kun</b>\n` +
        `💎 Tangalar: <b>${user.coins}</b>\n` +
        `📚 Topshirilgan darslar: <b>${passedCount} ta</b>`
      );
    };

    bot.command('statistika', async (ctx) => {
      const tgId = ctx.from?.id ? String(ctx.from.id) : '';
      const keyboard = new InlineKeyboard().webApp(
        '📊 Batafsil statistika',
        `${serverConfig.appUrl}/statistika`
      );
      await ctx.reply(formatUserStatsReply(tgId, ctx.from?.first_name || 'Talaba'), {
        parse_mode: 'HTML',
        reply_markup: keyboard,
      });
    });

    bot.command('kunlik', async (ctx) => {
      const state = db.getState();
      const lines = state.challenges.map(
        (c) => `• ${escapeHtml(c.title)} — <b>+${c.xpReward} XP</b>`
      );
      const keyboard = new InlineKeyboard().webApp(
        "Mashqlarni bajarish ⚡",
        serverConfig.appUrl
      );
      await ctx.reply(
        `🎯 <b>Bugungi kunlik topshiriqlar:</b>\n\n${lines.join('\n')}\n\n❄️ Qishki rejimda +${state.settings.winterBonusPct}% bonus XP!`,
        { parse_mode: 'HTML', reply_markup: keyboard }
      );
    });

    bot.command('id', async (ctx) => {
      const tgId = ctx.from?.id ? String(ctx.from.id) : 'nomalum';
      const adminFlag = tgId !== 'nomalum' && isTelegramAdmin(tgId);
      const keyboard = adminFlag
        ? new InlineKeyboard().webApp(
            '🛡️ Admin Panelni ochish',
            `${serverConfig.appUrl}/admin?uid=${encodeURIComponent(tgId)}`
          )
        : undefined;

      await ctx.reply(
        `🆔 <b>Sizning Telegram User ID:</b> <code>${escapeHtml(tgId)}</code>\n` +
          (adminFlag
            ? `✅ Bu ID Admin ro'yxatiga kiritilgan.`
            : `ℹ️ Admin kirish uchun ushbu ID ni Bosh Adminga yuboring.`),
        { parse_mode: 'HTML', reply_markup: keyboard }
      );
    });

    bot.command('admin', async (ctx) => {
      const tgId = ctx.from?.id ? String(ctx.from.id) : '';
      if (!tgId || !isTelegramAdmin(tgId)) {
        await ctx.reply(
          `⛔ Sizning User ID (<code>${escapeHtml(tgId)}</code>) admin sifatida ro'yxatdan o'tmagan.`,
          { parse_mode: 'HTML' }
        );
        return;
      }

      const keyboard = new InlineKeyboard().webApp(
        '🛡️ Admin Panelni ochish',
        `${serverConfig.appUrl}/admin?uid=${encodeURIComponent(tgId)}`
      );
      await ctx.reply(
        `🛡️ <b>Admin Panelga kirish ruxsati tasdiqlandi!</b>\n\n` +
          `Admin User ID: <code>${escapeHtml(tgId)}</code>\n` +
          `Panelni ochish uchun tugmani bosing:`,
        { parse_mode: 'HTML', reply_markup: keyboard }
      );
    });

    bot.command('yordam', async (ctx) => {
      await ctx.reply(
        `ℹ️ <b>Bot buyruqlari:</b>\n\n` +
          `/start — Asosiy menyu va Mini App\n` +
          `/kurslar — 4 ta kurs va 190 dars ro'yxati\n` +
          `/top — Haftalik Top 10 reyting\n` +
          `/statistika — Sizning o'quv ko'rsatkichlaringiz\n` +
          `/kunlik — Bugungi topshiriqlar\n` +
          `/id — Telegram User ID raqamingiz\n` +
          `/admin — Admin panel (adminlar uchun)`,
        { parse_mode: 'HTML' }
      );
    });

    bot.callbackQuery('top_weekly', async (ctx) => {
      await ctx.answerCallbackQuery();
      await ctx.reply(formatTopReply(), { parse_mode: 'HTML' });
    });

    bot.callbackQuery('my_stats', async (ctx) => {
      await ctx.answerCallbackQuery();
      const tgId = ctx.from?.id ? String(ctx.from.id) : '';
      await ctx.reply(formatUserStatsReply(tgId, ctx.from?.first_name || 'Talaba'), {
        parse_mode: 'HTML',
        reply_markup: new InlineKeyboard().webApp(
          '📊 Statistika sahifasi',
          `${serverConfig.appUrl}/statistika`
        ),
      });
    });

    bot.callbackQuery('invite_link', async (ctx) => {
      await ctx.answerCallbackQuery();
      const tgId = ctx.from?.id ? String(ctx.from.id) : 'uz';
      const botUser = this.botUsername || 'lingouz_bot';
      const refUrl = `https://t.me/${botUser}?start=ref_${encodeURIComponent(tgId)}`;
      await ctx.reply(
        `🎁 <b>Do'stlarni taklif qiling!</b>\n\n` +
          `Har bir do'stingiz qo'shilganda ikkalangizga ham <b>+50 💎 tanga</b> beriladi.\n\n` +
          `Havolangiz:\n<code>${escapeHtml(refUrl)}</code>`,
        { parse_mode: 'HTML' }
      );
    });

    bot.catch((err) => {
      this.lastError = err.message;
    });

    if (serverConfig.nodeEnv !== 'production' && !this.startedPolling) {
      this.startedPolling = true;
      bot.start().catch((err) => {
        this.startedPolling = false;
        this.lastError = err instanceof Error ? err.message : 'Polling xatosi';
      });
    }
  }

  public isConfigured(): boolean {
    return Boolean(this.bot && serverConfig.botToken);
  }

  public getStatus() {
    return {
      configured: this.isConfigured(),
      pollingActive: this.startedPolling,
      username: this.botUsername,
      adminTelegramIdsCount: serverConfig.adminTelegramIds.length,
      appUrl: serverConfig.appUrl,
      lastError: this.lastError,
      commands: ['/start', '/kurslar', '/top', '/statistika', '/kunlik', '/id', '/admin', '/yordam'],
    };
  }

  public handleWebhook(req: Request, res: Response): void {
    if (!this.bot) {
      res.status(503).json({ error: 'Bot sozlanmagan' });
      return;
    }
    if (serverConfig.botWebhookSecret) {
      const secretHeader = req.header('x-telegram-bot-api-secret-token') || '';
      if (secretHeader !== serverConfig.botWebhookSecret) {
        res.status(401).json({ error: 'Yaroqsiz webhook kaliti' });
        return;
      }
    }
    const cb = webhookCallback(this.bot, 'express');
    void cb(req, res);
  }

  public async sendDirectMessage(
    telegramId: string,
    text: string
  ): Promise<{ ok: boolean; simulated?: boolean; error?: string }> {
    if (!this.bot) {
      return { ok: true, simulated: true };
    }
    try {
      await this.bot.api.sendMessage(telegramId, text);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Xabar yuborilmadi' };
    }
  }

  public async broadcastBatch(
    telegramIds: string[],
    text: string
  ): Promise<{ sentCount: number; failedCount: number }> {
    let sentCount = 0;
    let failedCount = 0;

    if (!this.bot) {
      return { sentCount: telegramIds.length, failedCount: 0 };
    }

    for (let i = 0; i < telegramIds.length; i++) {
      const res = await this.sendDirectMessage(telegramIds[i], text);
      if (res.ok) sentCount += 1;
      else failedCount += 1;

      if ((i + 1) % 25 === 0) {
        await new Promise((r) => setTimeout(r, 1050));
      }
    }

    return { sentCount, failedCount };
  }
}

export const botManager = new TelegramBotManager();
