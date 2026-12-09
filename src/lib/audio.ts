import { musicEngine } from './music';

let fallbackCtx: AudioContext | null = null;

function getAudioTarget(): { ctx: AudioContext; destination: AudioNode } | null {
  if (typeof window === 'undefined') return null;
  const sfxBus = musicEngine.getSfxGain();
  if (sfxBus) {
    return { ctx: sfxBus.ctx, destination: sfxBus.gain };
  }
  if (!fallbackCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      fallbackCtx = new Ctx();
    }
  }
  if (fallbackCtx && fallbackCtx.state === 'suspended') {
    fallbackCtx.resume().catch(() => {});
  }
  return fallbackCtx ? { ctx: fallbackCtx, destination: fallbackCtx.destination } : null;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainValue: number = 0.12,
  delaySec: number = 0
): void {
  const target = getAudioTarget();
  if (!target) return;
  const { ctx, destination } = target;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + delaySec);

  gain.gain.setValueAtTime(0.001, ctx.currentTime + delaySec);
  gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + delaySec + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delaySec + duration);

  osc.connect(gain);
  gain.connect(destination);

  osc.start(ctx.currentTime + delaySec);
  osc.stop(ctx.currentTime + delaySec + duration + 0.02);
}

export function playSound(
  effect: 'correct' | 'wrong' | 'combo' | 'win' | 'lose' | 'flip' | 'tick',
  muted: boolean
): void {
  if (muted) return;
  try {
    switch (effect) {
      case 'correct':
        playTone(587.33, 0.11, 'triangle', 0.14, 0);
        playTone(880, 0.16, 'triangle', 0.14, 0.07);
        break;
      case 'wrong':
        playTone(220, 0.14, 'sawtooth', 0.08, 0);
        playTone(175, 0.2, 'sawtooth', 0.08, 0.09);
        break;
      case 'combo':
        playTone(523.25, 0.09, 'triangle', 0.13, 0);
        playTone(659.25, 0.09, 'triangle', 0.13, 0.06);
        playTone(783.99, 0.09, 'triangle', 0.13, 0.12);
        playTone(1046.5, 0.2, 'triangle', 0.15, 0.18);
        break;
      case 'win':
        playTone(523.25, 0.12, 'triangle', 0.14, 0);
        playTone(659.25, 0.12, 'triangle', 0.14, 0.1);
        playTone(783.99, 0.12, 'triangle', 0.14, 0.2);
        playTone(1046.5, 0.35, 'triangle', 0.16, 0.3);
        break;
      case 'lose':
        playTone(329.63, 0.18, 'sine', 0.12, 0);
        playTone(261.63, 0.2, 'sine', 0.12, 0.16);
        playTone(196.0, 0.32, 'sine', 0.12, 0.34);
        break;
      case 'flip':
        playTone(440, 0.06, 'sine', 0.07, 0);
        break;
      case 'tick':
        playTone(740, 0.04, 'sine', 0.05, 0);
        break;
    }
  } catch {
    // AudioContext blocked or unavailable
  }
}

export function triggerHaptic(pattern: number | number[]): void {
  if (typeof window !== 'undefined') {
    const tg = (window as unknown as {
      Telegram?: {
        WebApp?: {
          HapticFeedback?: {
            impactOccurred?: (style: 'light' | 'medium' | 'heavy') => void;
          };
        };
      };
    }).Telegram?.WebApp;
    try {
      tg?.HapticFeedback?.impactOccurred?.(Array.isArray(pattern) ? 'medium' : 'light');
    } catch {
      // ignore
    }
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore haptic failures
    }
  }
}

export function speakEnglish(text: string, rate: number = 0.95): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = rate;
      utterance.pitch = 1;
      const voices = window.speechSynthesis.getVoices();
      const enVoice =
        voices.find((v) => v.lang === 'en-US' && v.localService) ||
        voices.find((v) => v.lang.startsWith('en'));
      if (enVoice) utterance.voice = enVoice;

      let ducked = true;
      musicEngine.pushDuck();
      const cleanup = () => {
        if (ducked) {
          ducked = false;
          musicEngine.popDuck();
        }
        resolve();
      };
      utterance.onend = cleanup;
      utterance.onerror = cleanup;
      window.speechSynthesis.speak(utterance);
      // Safety fallback in case speechSynthesis hangs silently in headless browser
      window.setTimeout(cleanup, 3500);
    } catch {
      resolve();
    }
  });
}
