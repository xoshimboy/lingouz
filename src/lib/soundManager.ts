import { musicEngine } from './music';
import type { SoundAssetConfig } from '../types';

export type SoundEventKey =
  | 'correct'
  | 'wrong'
  | 'combo'
  | 'win'
  | 'lose'
  | 'levelUp'
  | 'challengeComplete'
  | 'rankUp';

const DEFAULT_UZBEK_PHRASES: Record<SoundEventKey, string> = {
  correct: 'Barakalla!',
  wrong: "Yana urinib ko'ring",
  combo: 'Ajoyib!',
  win: "Siz g'olibsiz!",
  lose: "Keyingi safar albatta yutasiz!",
  levelUp: 'Yangi daraja!',
  challengeComplete: 'Kunlik maqsad bajarildi!',
  rankUp: "Reytingda ko'tarildingiz!",
};

class SoundManager {
  private bufferCache = new Map<string, AudioBuffer>();
  private pendingLoads = new Map<string, Promise<AudioBuffer | null>>();
  private assetMap = new Map<string, SoundAssetConfig>();
  private authToken: string | null = null;
  private lastVoicePlayedAt = 0;

  public setAuthToken(token: string | null): void {
    this.authToken = token;
  }

  public setAssetConfigs(configs: SoundAssetConfig[]): void {
    this.assetMap.clear();
    for (const c of configs) {
      this.assetMap.set(c.key, c);
    }
  }

  public async preloadCommonVoices(): Promise<void> {
    if (!this.authToken) return;
    const keys: SoundEventKey[] = ['win', 'levelUp', 'challengeComplete'];
    await Promise.allSettled(keys.map((k) => this.loadVoiceBuffer(k)));
  }

  private async loadVoiceBuffer(key: SoundEventKey): Promise<AudioBuffer | null> {
    const cfg = this.assetMap.get(key);
    if (cfg && !cfg.enabled) return null;

    const customOrCachedUrl = cfg?.customAudioUrl || cfg?.audioUrl;
    const text = cfg?.text || DEFAULT_UZBEK_PHRASES[key];
    const cacheKey = `${key}:${customOrCachedUrl || text}`;

    const cached = this.bufferCache.get(cacheKey);
    if (cached) return cached;

    const pending = this.pendingLoads.get(cacheKey);
    if (pending) return pending;

    const loader = (async () => {
      try {
        const ctx = musicEngine.ensureContext();
        if (!ctx) return null;

        const url = customOrCachedUrl
          ? customOrCachedUrl
          : `/api/tts?key=${encodeURIComponent(key)}&text=${encodeURIComponent(text)}`;

        const headers: Record<string, string> = {};
        if (!customOrCachedUrl && this.authToken) {
          headers.Authorization = `Bearer ${this.authToken}`;
        }

        const res = await fetch(url, { headers });
        if (!res.ok) return null;
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('audio')) return null;

        const arrayBuf = await res.arrayBuffer();
        if (arrayBuf.byteLength < 64) return null;
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        this.bufferCache.set(cacheKey, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.pendingLoads.delete(cacheKey);
      }
    })();

    this.pendingLoads.set(cacheKey, loader);
    return loader;
  }

  public async playEventVoice(
    eventKey: SoundEventKey,
    options: { sfxEnabled: boolean; sfxVolume?: number }
  ): Promise<boolean> {
    if (!options.sfxEnabled) return false;
    const cfg = this.assetMap.get(eventKey);
    if (cfg && !cfg.enabled) return false;

    // Avoid voice overlap spam on rapid correct/wrong answers
    const now = Date.now();
    if (
      (eventKey === 'correct' || eventKey === 'wrong') &&
      now - this.lastVoicePlayedAt < 4500
    ) {
      return false;
    }

    const buffer = await this.loadVoiceBuffer(eventKey);
    if (!buffer) return false;

    const bus = musicEngine.getSfxGain();
    if (!bus) return false;

    try {
      this.lastVoicePlayedAt = Date.now();
      const source = bus.ctx.createBufferSource();
      const eventGain = bus.ctx.createGain();
      source.buffer = buffer;
      const vol = (cfg?.volume ?? 1) * (options.sfxVolume ?? 0.9);
      eventGain.gain.value = Math.max(0, Math.min(1.5, vol));

      source.connect(eventGain);
      eventGain.connect(bus.gain);

      musicEngine.pushDuck();
      source.onended = () => {
        musicEngine.popDuck();
        try {
          source.disconnect();
          eventGain.disconnect();
        } catch {
          // ignore
        }
      };
      source.start(0);
      return true;
    } catch {
      musicEngine.popDuck();
      return false;
    }
  }
}

export const soundManager = new SoundManager();
