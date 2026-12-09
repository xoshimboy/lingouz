import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { serverConfig } from '../config.ts';
import { db } from '../db.ts';
import { safeResolveWithin } from '../security.ts';

export interface TtsSynthesizeOptions {
  text: string;
  voice?: string;
  eventKey?: string;
}

export interface TtsResult {
  audioBuffer: Buffer;
  contentType: string;
  cacheHit: boolean;
  fileName: string;
}

export interface TtsProvider {
  synthesize(options: TtsSynthesizeOptions): Promise<{ buffer: Buffer; contentType: string } | null>;
}

class KamronbekHttpTtsProvider implements TtsProvider {
  async synthesize(options: TtsSynthesizeOptions): Promise<{ buffer: Buffer; contentType: string } | null> {
    if (!serverConfig.ttsApiKey || !serverConfig.ttsBaseUrl) {
      return null;
    }

    const endpoint = serverConfig.ttsBaseUrl.endsWith('/tts')
      ? serverConfig.ttsBaseUrl
      : `${serverConfig.ttsBaseUrl}/tts`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${serverConfig.ttsApiKey}`,
        'x-api-key': serverConfig.ttsApiKey,
      },
      body: JSON.stringify({
        text: options.text,
        voice: options.voice || serverConfig.ttsVoice || 'kamronbek',
        format: 'mp3',
      }),
    });

    if (!res.ok) {
      throw new Error(`TTS provider HTTP ${res.status}`);
    }

    const contentType = res.headers.get('content-type') || 'audio/mpeg';
    const arr = await res.arrayBuffer();
    return {
      buffer: Buffer.from(arr),
      contentType,
    };
  }
}

export class TtsService {
  private provider: TtsProvider;

  constructor(provider: TtsProvider = new KamronbekHttpTtsProvider()) {
    this.provider = provider;
    fs.mkdirSync(serverConfig.ttsCacheDir, { recursive: true });
    fs.mkdirSync(serverConfig.customAudioDir, { recursive: true });
  }

  public isConfigured(): boolean {
    return Boolean(serverConfig.ttsApiKey && serverConfig.ttsBaseUrl);
  }

  private bumpMonth(): void {
    const monthKey = new Date().toISOString().slice(0, 7);
    const state = db.getState();
    if (state.ttsUsage.monthKey !== monthKey) {
      state.ttsUsage = { monthKey, requestsCount: 0, cacheHits: 0, errorsCount: 0 };
    }
  }

  public async getOrSynthesize(options: TtsSynthesizeOptions): Promise<TtsResult | null> {
    this.bumpMonth();
    const state = db.getState();
    const voice = options.voice || serverConfig.ttsVoice || 'kamronbek';
    const cleanText = options.text.trim().slice(0, 220);
    if (!cleanText) return null;

    const hash = crypto
      .createHash('sha256')
      .update(`${voice}:${cleanText}`)
      .digest('hex')
      .slice(0, 32);
    const fileName = `${hash}.mp3`;
    const cachedPath = safeResolveWithin(serverConfig.ttsCacheDir, fileName);

    if (cachedPath && fs.existsSync(cachedPath)) {
      state.ttsUsage.cacheHits += 1;
      db.save();
      return {
        audioBuffer: fs.readFileSync(cachedPath),
        contentType: 'audio/mpeg',
        cacheHit: true,
        fileName,
      };
    }

    if (!this.isConfigured()) {
      return null;
    }

    try {
      state.ttsUsage.requestsCount += 1;
      const out = await this.provider.synthesize({
        text: cleanText,
        voice,
        eventKey: options.eventKey,
      });
      if (!out || out.buffer.length < 32) return null;

      if (cachedPath) {
        fs.writeFileSync(cachedPath, out.buffer);
      }

      if (options.eventKey) {
        const asset = state.soundAssets.find((a) => a.key === options.eventKey);
        if (asset) {
          asset.audioUrl = `/api/tts/cached/${fileName}`;
          asset.updatedAt = new Date().toISOString();
        }
      }
      db.save();

      return {
        audioBuffer: out.buffer,
        contentType: out.contentType,
        cacheHit: false,
        fileName,
      };
    } catch (err) {
      state.ttsUsage.errorsCount += 1;
      state.ttsErrors.unshift({
        id: `tts-err-${Date.now()}`,
        eventKey: options.eventKey || 'custom',
        text: cleanText,
        error: err instanceof Error ? err.message : 'TTS xatolik',
        createdAt: new Date().toISOString(),
      });
      state.ttsErrors = state.ttsErrors.slice(0, 50);
      db.save();
      return null;
    }
  }

  public getCachedFile(fileName: string): Buffer | null {
    const resolved = safeResolveWithin(serverConfig.ttsCacheDir, fileName);
    if (!resolved || !fs.existsSync(resolved)) return null;
    return fs.readFileSync(resolved);
  }

  public saveCustomAudio(eventKey: string, ext: string, buffer: Buffer): string | null {
    const safeExt = ext === '.wav' ? '.wav' : '.mp3';
    const fileName = `${eventKey.replace(/[^a-zA-Z0-9_-]/g, '')}-${Date.now()}${safeExt}`;
    const resolved = safeResolveWithin(serverConfig.customAudioDir, fileName);
    if (!resolved) return null;
    fs.writeFileSync(resolved, buffer);
    return `/api/tts/custom/${fileName}`;
  }

  public getCustomAudio(fileName: string): { buffer: Buffer; contentType: string } | null {
    const resolved = safeResolveWithin(serverConfig.customAudioDir, fileName);
    if (!resolved || !fs.existsSync(resolved)) return null;
    const contentType = path.extname(resolved) === '.wav' ? 'audio/wav' : 'audio/mpeg';
    return { buffer: fs.readFileSync(resolved), contentType };
  }
}

export const ttsService = new TtsService();
