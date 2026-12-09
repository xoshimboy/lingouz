import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pino from 'pino';
import { createServer as createViteServer } from 'vite';
import { serverConfig } from './server/config.ts';
import { safeResolveWithin } from './server/security.ts';
import adminRouter from './server/routes/admin.ts';
import authRouter from './server/routes/auth.ts';
import coursesRouter from './server/routes/courses.ts';
import gamesRouter from './server/routes/games.ts';
import leaderboardRouter from './server/routes/leaderboard.ts';
import leadsRouter from './server/routes/leads.ts';
import musicRouter from './server/routes/music.ts';
import ttsRouter from './server/routes/tts.ts';
import { botManager } from './server/services/bot.ts';
import { realtimeHub } from './server/ws.ts';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);

  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: false, // Allow Vite/Telegram Mini App inline script & iframe preview
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || serverConfig.allowedOrigins.length === 0) {
          callback(null, true);
          return;
        }
        if (serverConfig.allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('CORS ruxsat etilmagan'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, status: 'healthy', service: 'lingouz-api' });
  });

  app.get('/api/media/:folder/:fileName', (req, res) => {
    const folder = req.params.folder;
    const baseDir =
      folder === 'avatars'
        ? serverConfig.avatarsDir
        : folder === 'images'
        ? serverConfig.imagesDir
        : null;
    if (!baseDir) {
      res.status(404).end();
      return;
    }
    const resolved = safeResolveWithin(baseDir, req.params.fileName);
    if (!resolved || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolved);
  });

  app.use('/api/auth', authRouter);
  app.use('/api/courses', coursesRouter);
  app.use('/api/games', gamesRouter);
  app.use('/api/leaderboard', leaderboardRouter);
  app.use('/api/leads', leadsRouter);
  app.use('/api/tts', ttsRouter);
  app.use('/api/music', musicRouter);
  app.use('/api/admin', adminRouter);

  app.post('/api/bot/webhook', (req, res) => {
    botManager.handleWebhook(req, res);
  });

  // Initialize Telegram bot & WebSocket hub
  botManager.init();
  realtimeHub.attach(httpServer);

  if (serverConfig.nodeEnv !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Centralized error handler without leaking stack traces
  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      logger.error({ err: err.message }, 'Unhandled server error');
      if (!res.headersSent) {
        res.status(500).json({ error: 'Serverda ichki xatolik yuz berdi' });
      }
    }
  );

  httpServer.listen(serverConfig.port, '0.0.0.0', () => {
    logger.info(
      {
        port: serverConfig.port,
        botConfigured: botManager.isConfigured(),
        ephemeralJwt: serverConfig.usingEphemeralJwt,
      },
      'LingoUZ server ishga tushdi'
    );
  });

  const shutdown = () => {
    realtimeHub.close();
    httpServer.close(() => {
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

void startServer();
