import fs from 'node:fs';
import path from 'node:path';
import { Bot, InlineKeyboard, webhookCallback } from 'grammy';
import { generateText } from 'ai';
import type { Request, Response } from 'express';
import { serverConfig } from '../config.ts';
import { computeLeaderboardRanks, db } from '../db.ts';
import { getTashkentWeekInfo } from '../../src/lib/winter.ts';

const AI_MODEL = 'google/gemini-2.5-flash';
const AI_SYSTEM_PROMPT =
  "Siz LingoUZ ta'lim platformasining yordamchisisiz. Ingliz tili, CapCut video montaj, mobilografiya va kompyuter savodxonligi bo'yicha qisqa, aniq va o'zbek tilida javob bering. Platforma bo'yicha savollarda foydalanuvchini /kurslar yoki Mini App ga yo'naltiring.";
const AI_MAX_OUTPUT_TOKENS = 600;
const AI_HISTORY_LIMIT = 10;
const BOT_MOUNT_MAX_ATTEMPTS = 10;

type ChatTurn = { role: 'user' | 'assistant'; content: string };
const aiChatHistory = new Map<number, ChatTurn[]>();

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

function maskToken(token: string): string {
  if (!token) return '';
  if (token.length <= 12) return '***';
  return `${token.slice(0, 6)}...${token.slice(-4)}`;
}

function readRuntimeBotToken(): string {
  try {
    if (!fs.existsSync(serverConfig.botRuntimeFile)) return '';
    const parsed = JSON.parse(fs.readFileSync(serverConfig.botRuntimeFile, 'utf8')) as {
      token?: string;
    };
    return typeof parsed?.token === 'string' ? parsed.token.trim() : '';
  } catch {
    return '';
  }
}

function writeRuntimeBotToken(token: string): void {
  fs.mkdirSync(path.dirname(serverConfig.botRuntimeFile), { recursive: true });
  fs.writeFileSync(
    serverConfig.botRuntimeFile,
    JSON.stringify({ token, updatedAt: new Date().toISOString() }, null, 2),
    { encoding: 'utf8', mode: 0o600 }
  );
}

function clearRuntimeBotToken(): void {
  try {
    if (fs.existsSync(serverConfig.botRuntimeFile)) {
      fs.unlinkSync(serverConfig.botRuntimeFile);
    }
  } catch {
    // ignore
  }
}

export interface SimulatedButton {
  label: string;
  type: 'webapp' | 'callback';
  target: string;
}

class TelegramBotManager {
  private bot: Bot | null = null;
  private activeToken = '';
  private tokenSource: 'env' | 'runtime' | 'none' = 'none';
  private startedPolling = false;
  private botUsername: string | null = null;
  private lastError: string | null = null;

  public getActiveToken(): string {
    return this.activeToken || serverConfig.botToken || '';
  }

  public init(): void {
    const envToken = serverConfig.botToken;
    const runtimeToken = readRuntimeBotToken();
    const token = envToken || runtimeToken;
    if (!token) {
      this.tokenSource = 'none';
      return;
    }
    this.tokenSource = envToken ? 'env' : 'runtime';
    void this.mountWithRetry(token);
  }

  private async mountWithRetry(token: string, attempt = 1): Promise<void> {
    if (attempt > 1 && this.activeToken !== token) return;
    const res = await this.mountBotInstance(token, false);
    if (res.ok || attempt >= BOT_MOUNT_MAX_ATTEMPTS) return;
    const delayMs = Math.min(60_000, 2_000 * 2 ** (attempt - 1));
    setTimeout(() => void this.mountWithRetry(token, attempt + 1), delayMs);
  }

  private buildStartMessage(tgId: string, firstName: string, payload = '') {
    const webAppUrl = payload
      ? `${serverConfig.appUrl}?startapp=${encodeURIComponent(payload)}`
      : serverConfig.appUrl;

    const buttons: SimulatedButton[] = [
      { label: 'Platformani ochish 🚀', type: 'webapp', target: webAppUrl },
      { label: '📚 4 ta Kurs', type: 'webapp', target: `${serverConfig.appUrl}/kurslar` },
      { label: '🏆 Top 10', type: 'callback', target: 'top_weekly' },
      { label: '📊 Natijam', type: 'callback', target: 'my_stats' },
      { label: "🎁 Do'stlarni taklif", type: 'callback', target: 'invite_link' },
    ];
    if (tgId && isTelegramAdmin(tgId)) {
      buttons.push({
        label: '🛡️ Admin Panel',
        type: 'webapp',
        target: `${serverConfig.appUrl}/admin?uid=${encodeURIComponent(tgId)}`,
      });
    }

    const html =
      `Assalomu alaykum, <b>${escapeHtml(firstName || "do'st")}</b>! ❄️\n\n` +
      `<b>LingoUZ Ta'lim Platformasi</b>ga xush kelibsiz:\n` +
      `• 4 ta to'liq video kurs (190+ dars), konspekt, flesh-lug'at va 20 savolli testlar\n` +
      `• 7 ta ingliz tili o'yini va +10% Qishki XP bonusi\n` +
      `• Sizning ID: <code>${escapeHtml(tgId || 'nomalum')}</code>`;

    return { html, buttons };
  }

  private formatCoursesMessage() {
    const html =
      `📚 <b>Ta'lim platformasi — 4 ta kurs:</b>\n\n` +
      `1. <b>Ingliz tili (0 dan)</b> — 100 dars + Kirish\n` +
      `2. <b>CapCut video montaj</b> — 39 dars\n` +
      `3. <b>Mobilografiya</b> — 22 dars\n` +
      `4. <b>Kompyuter savodxonligi</b> — 29 dars\n\n` +
      `Quyidagi tugma orqali kerakli kursni tanlang:`;

    const buttons: SimulatedButton[] = [
      { label: '🇬🇧 Ingliz tili (101 dars)', type: 'webapp', target: `${serverConfig.appUrl}/kurs/ingliz-tili` },
      { label: '🎬 CapCut montaj (39 dars)', type: 'webapp', target: `${serverConfig.appUrl}/kurs/capcut` },
      { label: '📱 Mobilografiya (22 dars)', type: 'webapp', target: `${serverConfig.appUrl}/kurs/mobilografiya` },
      { label: '💻 Kompyuter savodxonligi (29 dars)', type: 'webapp', target: `${serverConfig.appUrl}/kurs/kompyuter` },
      { label: '📊 Statistika va Zaif joylar', type: 'webapp', target: `${serverConfig.appUrl}/statistika` },
    ];
    return { html, buttons };
  }

  private formatTopReply(): string {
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
  }

  private formatUserStatsReply(tgId: string, fallbackName: string): string {
    const state = db.getState();
    const user = state.users.find((u) => u.telegramId === tgId || u.id === tgId);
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
  }

  private toInlineKeyboard(buttons: SimulatedButton[]): InlineKeyboard {
    const kb = new InlineKeyboard();
    buttons.forEach((btn, idx) => {
      if (btn.type === 'webapp') {
        kb.webApp(btn.label, btn.target);
      } else {
        kb.text(btn.label, btn.target);
      }
      if (idx % 2 === 1 && idx < buttons.length - 1) kb.row();
    });
    return kb;
  }

  private registerHandlers(bot: Bot): void {
    bot.command('start', async (ctx) => {
      const payload = typeof ctx.match === 'string' ? ctx.match.trim() : '';
      const tgId = ctx.from?.id ? String(ctx.from.id) : '';
      const firstName = ctx.from?.first_name || "do'st";
      const { html, buttons } = this.buildStartMessage(tgId, firstName, payload);
      const kb = new InlineKeyboard()
        .webApp(buttons[0].label, buttons[0].target)
        .webApp(buttons[1].label, buttons[1].target)
        .row()
        .text('🏆 Top 10', 'top_weekly')
        .text('📊 Natijam', 'my_stats')
        .row()
        .text("🎁 Do'stlarni taklif", 'invite_link');
      if (buttons[5]) {
        kb.row().webApp(buttons[5].label, buttons[5].target);
      }
      await ctx.reply(html, { parse_mode: 'HTML', reply_markup: kb });
    });

    bot.command('kurslar', async (ctx) => {
      const { html, buttons } = this.formatCoursesMessage();
      const kb = new InlineKeyboard();
      buttons.forEach((b, idx) => {
        kb.webApp(b.label, b.target);
        if (idx < buttons.length - 1) kb.row();
      });
      await ctx.reply(html, { parse_mode: 'HTML', reply_markup: kb });
    });

    bot.command('top', async (ctx) => {
      const keyboard = new InlineKeyboard().webApp('Reytingni ochish 🏆', serverConfig.appUrl);
      await ctx.reply(this.formatTopReply(), { parse_mode: 'HTML', reply_markup: keyboard });
    });

    bot.command('statistika', async (ctx) => {
      const tgId = ctx.from?.id ? String(ctx.from.id) : '';
      const keyboard = new InlineKeyboard().webApp(
        '📊 Batafsil statistika',
        `${serverConfig.appUrl}/statistika`
      );
      await ctx.reply(this.formatUserStatsReply(tgId, ctx.from?.first_name || 'Talaba'), {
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
      await ctx.reply(this.formatTopReply(), { parse_mode: 'HTML' });
    });

    bot.callbackQuery('my_stats', async (ctx) => {
      await ctx.answerCallbackQuery();
      const tgId = ctx.from?.id ? String(ctx.from.id) : '';
      await ctx.reply(this.formatUserStatsReply(tgId, ctx.from?.first_name || 'Talaba'), {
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

    bot.on('message:text', async (ctx) => {
      const userText = ctx.message.text.trim();
      if (!userText || userText.startsWith('/')) return;

      const chatId = ctx.chat.id;
      const history = aiChatHistory.get(chatId) ?? [];
      const messages: ChatTurn[] = [...history, { role: 'user', content: userText }];

      await ctx.replyWithChatAction('typing');
      try {
        const { text } = await generateText({
          model: AI_MODEL,
          system: AI_SYSTEM_PROMPT,
          messages,
          maxOutputTokens: AI_MAX_OUTPUT_TOKENS,
        });
        const answer = text.trim() || "Javob topa olmadim. Savolingizni boshqacha yozib ko'ring.";
        aiChatHistory.set(
          chatId,
          [...messages, { role: 'assistant' as const, content: answer }].slice(-AI_HISTORY_LIMIT)
        );
        await ctx.reply(answer);
      } catch {
        await ctx.reply("Hozir AI javob bera olmadi. Birozdan so'ng qayta urinib ko'ring.");
      }
    });

    bot.catch((err) => {
      this.lastError = err.message;
    });
  }

  private async mountBotInstance(
    token: string,
    strictVerify: boolean
  ): Promise<{ ok: boolean; username?: string | null; error?: string }> {
    const candidate = new Bot(token);
    this.registerHandlers(candidate);

    try {
      const me = await candidate.api.getMe();
      await this.stopActiveInstance();
      this.bot = candidate;
      this.activeToken = token;
      this.botUsername = me.username || null;
      this.lastError = null;

      if (serverConfig.nodeEnv !== 'production') {
        this.startedPolling = true;
        candidate.start().catch((err) => {
          this.startedPolling = false;
          this.lastError = err instanceof Error ? err.message : 'Polling xatosi';
        });
      }

      void candidate.api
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

      return { ok: true, username: this.botUsername };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Telegram bot tokenini tekshirib bo‘lmadi';
      this.lastError = msg;
      if (strictVerify) {
        return {
          ok: false,
          error: "Bot tokeni noto'g'ri yoki Telegram API ga ulanib bo'lmadi",
        };
      }
      // Keep bot handlers available for webhook mode if configured via env
      this.bot = candidate;
      this.activeToken = token;
      return { ok: false, error: msg };
    }
  }

  private async stopActiveInstance(): Promise<void> {
    if (this.bot && this.startedPolling) {
      try {
        await this.bot.stop();
      } catch {
        // ignore
      }
    }
    this.startedPolling = false;
    this.bot = null;
  }

  public async configureAndStart(
    rawToken: string
  ): Promise<{ ok: boolean; username?: string | null; error?: string }> {
    const trimmed = rawToken.trim();
    if (!/^\d{5,}:[A-Za-z0-9_-]{20,}$/.test(trimmed)) {
      return {
        ok: false,
        error: "Token formati noto'g'ri (masalan: 123456789:AAH... ko'rinishida bo'lishi kerak)",
      };
    }

    const res = await this.mountBotInstance(trimmed, true);
    if (!res.ok) return res;

    writeRuntimeBotToken(trimmed);
    this.tokenSource = 'runtime';
    return res;
  }

  public async disconnectBot(): Promise<void> {
    await this.stopActiveInstance();
    this.activeToken = '';
    this.botUsername = null;
    this.lastError = null;
    clearRuntimeBotToken();
    this.tokenSource = serverConfig.botToken ? 'env' : 'none';
  }

  public simulateCommand(
    rawCommand: string,
    actor: { id: string; name: string }
  ): { ok: boolean; command: string; html: string; buttons: SimulatedButton[] } {
    const cmd = rawCommand.trim().toLowerCase().split(/\s+/)[0];
    const tgId = actor.id || '100001';
    const name = actor.name || 'Talaba';

    if (cmd === '/start') {
      const out = this.buildStartMessage(tgId, name);
      return { ok: true, command: '/start', ...out };
    }
    if (cmd === '/kurslar') {
      const out = this.formatCoursesMessage();
      return { ok: true, command: '/kurslar', ...out };
    }
    if (cmd === '/top') {
      return {
        ok: true,
        command: '/top',
        html: this.formatTopReply(),
        buttons: [{ label: 'Reytingni ochish 🏆', type: 'webapp', target: serverConfig.appUrl }],
      };
    }
    if (cmd === '/statistika') {
      return {
        ok: true,
        command: '/statistika',
        html: this.formatUserStatsReply(tgId, name),
        buttons: [
          {
            label: '📊 Batafsil statistika',
            type: 'webapp',
            target: `${serverConfig.appUrl}/statistika`,
          },
        ],
      };
    }
    if (cmd === '/kunlik') {
      const state = db.getState();
      const lines = state.challenges.map(
        (c) => `• ${escapeHtml(c.title)} — <b>+${c.xpReward} XP</b>`
      );
      return {
        ok: true,
        command: '/kunlik',
        html: `🎯 <b>Bugungi kunlik topshiriqlar:</b>\n\n${lines.join('\n')}\n\n❄️ Qishki rejimda +${state.settings.winterBonusPct}% bonus XP!`,
        buttons: [{ label: 'Mashqlarni bajarish ⚡', type: 'webapp', target: serverConfig.appUrl }],
      };
    }
    if (cmd === '/id') {
      const adminFlag = isTelegramAdmin(tgId);
      return {
        ok: true,
        command: '/id',
        html:
          `🆔 <b>Sizning Telegram User ID:</b> <code>${escapeHtml(tgId)}</code>\n` +
          (adminFlag
            ? `✅ Bu ID Admin ro'yxatiga kiritilgan.`
            : `ℹ️ Admin kirish uchun ushbu ID ni Bosh Adminga yuboring.`),
        buttons: adminFlag
          ? [
              {
                label: '🛡️ Admin Panelni ochish',
                type: 'webapp',
                target: `${serverConfig.appUrl}/admin?uid=${encodeURIComponent(tgId)}`,
              },
            ]
          : [],
      };
    }
    if (cmd === '/admin') {
      const adminFlag = isTelegramAdmin(tgId);
      return {
        ok: true,
        command: '/admin',
        html: adminFlag
          ? `🛡️ <b>Admin Panelga kirish ruxsati tasdiqlandi!</b>\n\nAdmin User ID: <code>${escapeHtml(tgId)}</code>`
          : `⛔ Sizning User ID (<code>${escapeHtml(tgId)}</code>) admin sifatida ro'yxatdan o'tmagan.`,
        buttons: adminFlag
          ? [
              {
                label: '🛡️ Admin Panelni ochish',
                type: 'webapp',
                target: `${serverConfig.appUrl}/admin?uid=${encodeURIComponent(tgId)}`,
              },
            ]
          : [],
      };
    }
    return {
      ok: true,
      command: cmd || '/yordam',
      html:
        `ℹ️ <b>Bot buyruqlari:</b>\n\n` +
        `/start — Asosiy menyu va Mini App\n` +
        `/kurslar — 4 ta kurs va 190 dars ro'yxati\n` +
        `/top — Haftalik Top 10 reyting\n` +
        `/statistika — Sizning o'quv ko'rsatkichlaringiz\n` +
        `/kunlik — Bugungi topshiriqlar\n` +
        `/id — Telegram User ID raqamingiz\n` +
        `/admin — Admin panel (adminlar uchun)`,
      buttons: [],
    };
  }

  public isConfigured(): boolean {
    return Boolean(this.bot && this.getActiveToken());
  }

  public getStatus() {
    const tok = this.getActiveToken();
    return {
      configured: this.isConfigured(),
      source: this.tokenSource,
      maskedToken: tok ? maskToken(tok) : '',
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
