import { musicEngine } from './music';

let memCtx: AudioContext | null = null;
const activeNodes = new Set<AudioNode>();

function getTarget(): { ctx: AudioContext; destination: AudioNode } | null {
  if (typeof window === 'undefined') return null;
  const sfxBus = musicEngine.getSfxGain();
  if (sfxBus) return { ctx: sfxBus.ctx, destination: sfxBus.gain };
  if (!memCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) memCtx = new Ctx();
  }
  if (memCtx && memCtx.state === 'suspended') {
    memCtx.resume().catch(() => {});
  }
  return memCtx ? { ctx: memCtx, destination: memCtx.destination } : null;
}

export function playMemoryTone(
  freq: number,
  duration = 0.18,
  type: OscillatorType = 'sine',
  volume = 0.14,
  delaySec = 0,
  muted = false
): void {
  if (muted) return;
  const target = getTarget();
  if (!target) return;
  const { ctx, destination } = target;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const startAt = ctx.currentTime + delaySec;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startAt);
    gain.gain.setValueAtTime(0.001, startAt);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.002, volume), startAt + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
    osc.connect(gain);
    gain.connect(destination);
    activeNodes.add(osc);
    osc.onended = () => {
      activeNodes.delete(osc);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    osc.start(startAt);
    osc.stop(startAt + duration + 0.02);
  } catch {
    // ignore WebAudio restrictions
  }
}

const SIMON_FREQS = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];

export function playSimonPadTone(index: number, muted = false): void {
  const freq = SIMON_FREQS[index % SIMON_FREQS.length];
  playMemoryTone(freq, 0.24, 'triangle', 0.16, 0, muted);
}

export function playMemorySfx(
  kind: 'flip' | 'match' | 'correct' | 'wrong' | 'tick' | 'win' | 'lose',
  muted = false
): void {
  if (muted) return;
  switch (kind) {
    case 'flip':
      playMemoryTone(480, 0.06, 'sine', 0.07);
      break;
    case 'match':
      playMemoryTone(587.33, 0.1, 'triangle', 0.12, 0);
      playMemoryTone(783.99, 0.14, 'triangle', 0.13, 0.06);
      break;
    case 'correct':
      playMemoryTone(523.25, 0.09, 'triangle', 0.12, 0);
      playMemoryTone(783.99, 0.15, 'triangle', 0.14, 0.07);
      break;
    case 'wrong':
      playMemoryTone(210, 0.13, 'sawtooth', 0.08, 0);
      playMemoryTone(165, 0.18, 'sawtooth', 0.08, 0.09);
      break;
    case 'tick':
      playMemoryTone(680, 0.04, 'sine', 0.05);
      break;
    case 'win':
      playMemoryTone(523.25, 0.11, 'triangle', 0.13, 0);
      playMemoryTone(659.25, 0.11, 'triangle', 0.13, 0.09);
      playMemoryTone(783.99, 0.12, 'triangle', 0.14, 0.18);
      playMemoryTone(1046.5, 0.3, 'triangle', 0.15, 0.28);
      break;
    case 'lose':
      playMemoryTone(329.63, 0.16, 'sine', 0.11, 0);
      playMemoryTone(246.94, 0.26, 'sine', 0.11, 0.15);
      break;
  }
}

export function cleanupMemoryAudio(): void {
  for (const node of activeNodes) {
    try {
      (node as OscillatorNode).stop?.();
      node.disconnect();
    } catch {
      // ignore
    }
  }
  activeNodes.clear();
}
