import type { BuiltInTrackId, MusicTrackMeta } from '../types';

export const BUILT_IN_TRACKS: MusicTrackMeta[] = [
  {
    id: 'winter-night',
    title: 'Qishki tun',
    subtitle: 'Sokin pentatonik ohang va iliq akkordlar',
    emoji: '🌙',
    source: 'synth',
  },
  {
    id: 'snowfall',
    title: "Qor yog'moqda",
    subtitle: 'Yumshoq musiqa qutichasi va shildirash',
    emoji: '❄️',
    source: 'synth',
  },
  {
    id: 'new-year',
    title: 'Yangi yil',
    subtitle: 'Bayramona qo‘ng‘iroqchalar va sokin ritm',
    emoji: '🎄',
    source: 'synth',
  },
];

interface TrackPattern {
  tempoMs: number;
  padChords: number[][];
  melodyScale: number[];
  shimmerFreqs: number[];
  padWave: OscillatorType;
}

const TRACK_PATTERNS: Record<BuiltInTrackId, TrackPattern> = {
  'winter-night': {
    tempoMs: 900,
    padChords: [
      [130.81, 196.0, 246.94], // C3 G3 B3
      [110.0, 164.81, 220.0], // A2 E3 A3
      [87.31, 130.81, 174.61], // F2 C3 F3
      [98.0, 146.83, 196.0], // G2 D3 G3
    ],
    // Original C major pentatonic gentle frequencies (C5..G6)
    melodyScale: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66],
    shimmerFreqs: [2093, 2637, 3136],
    padWave: 'sine',
  },
  snowfall: {
    tempoMs: 780,
    padChords: [
      [146.83, 220.0, 261.63], // Dm7 feel
      [116.54, 174.61, 220.0], // Bbmaj7 feel
      [130.81, 196.0, 261.63], // Csus
      [110.0, 164.81, 220.0], // Am
    ],
    // Original F major pentatonic
    melodyScale: [587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5],
    shimmerFreqs: [2349, 2793, 3520],
    padWave: 'triangle',
  },
  'new-year': {
    tempoMs: 720,
    padChords: [
      [196.0, 246.94, 293.66], // G
      [164.81, 246.94, 329.63], // Em
      [130.81, 196.0, 261.63], // C
      [146.83, 220.0, 293.66], // D
    ],
    // Original G major pentatonic
    melodyScale: [587.33, 659.25, 783.99, 987.77, 1174.66, 1318.5, 1567.98],
    shimmerFreqs: [2637, 3136, 3951],
    padWave: 'sine',
  },
};

function createReverbImpulse(ctx: AudioContext, seconds = 2.4, decay = 2.6): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      channelData[i] = (Math.random() * 2 - 1) * env * 0.42;
    }
  }
  return impulse;
}

export class WinterMusicEngine {
  private ctx: AudioContext | null = null;
  private musicMasterGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private sfxMasterGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private analyser: AnalyserNode | null = null;

  private activePadOscs: OscillatorNode[] = [];
  private activePadGains: GainNode[] = [];
  private stepTimer: number | null = null;
  private localAudioEl: HTMLAudioElement | null = null;
  private localMediaSource: MediaElementAudioSourceNode | null = null;

  private isPlaying = false;
  private currentTrackId = 'winter-night';
  private userVolume = 0.5;
  private duckCount = 0;
  private inGame = false;
  private stepIdx = 0;
  private localTracks: MusicTrackMeta[] = [];

  public setLocalTracks(tracks: MusicTrackMeta[]): void {
    this.localTracks = tracks;
  }

  public getAllTracks(): MusicTrackMeta[] {
    return [...BUILT_IN_TRACKS, ...this.localTracks];
  }

  public ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();

      this.musicMasterGain = this.ctx.createGain();
      this.musicMasterGain.gain.value = 0;

      this.duckGain = this.ctx.createGain();
      this.duckGain.gain.value = 1;

      this.sfxMasterGain = this.ctx.createGain();
      this.sfxMasterGain.gain.value = 0.85;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;

      this.convolver = this.ctx.createConvolver();
      this.convolver.buffer = createReverbImpulse(this.ctx);

      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.32;

      this.musicMasterGain.connect(this.duckGain);
      this.duckGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.musicMasterGain.connect(this.convolver);
      this.convolver.connect(wetGain);
      wetGain.connect(this.duckGain);

      this.sfxMasterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public getSfxGain(): { ctx: AudioContext; gain: GainNode } | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxMasterGain) return null;
    return { ctx, gain: this.sfxMasterGain };
  }

  public setSfxVolume(vol: number): void {
    if (!this.ctx || !this.sfxMasterGain) return;
    const clamped = Math.max(0, Math.min(1, vol));
    this.sfxMasterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.04);
  }

  public setVolume(vol: number): void {
    this.userVolume = Math.max(0, Math.min(1, vol));
    this.applyEffectiveVolume(0.12);
  }

  public setInGame(inGame: boolean): void {
    this.inGame = inGame;
    this.applyEffectiveVolume(0.25);
  }

  public pushDuck(): void {
    this.duckCount += 1;
    this.applyEffectiveVolume(0.12);
  }

  public popDuck(): void {
    this.duckCount = Math.max(0, this.duckCount - 1);
    this.applyEffectiveVolume(0.35);
  }

  private applyEffectiveVolume(timeConstant = 0.2): void {
    if (!this.ctx || !this.musicMasterGain || !this.duckGain) return;
    const now = this.ctx.currentTime;
    const gameFactor = this.inGame ? 0.65 : 1;
    const duckFactor = this.duckCount > 0 ? 0.25 : 1;
    const targetMaster = this.isPlaying ? this.userVolume * gameFactor * 0.42 : 0;

    this.musicMasterGain.gain.setTargetAtTime(targetMaster, now, timeConstant);
    this.duckGain.gain.setTargetAtTime(duckFactor, now, 0.08);
  }

  public async start(trackId?: string, fadeInSec = 2): Promise<void> {
    if (trackId) {
      this.currentTrackId = trackId;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.musicMasterGain) return;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Autoplay may still be blocked until direct click
      }
    }

    this.stopGenerators();
    this.isPlaying = true;

    // Fade in cleanly from 0 over 2 seconds
    const now = ctx.currentTime;
    this.musicMasterGain.gain.cancelScheduledValues(now);
    this.musicMasterGain.gain.setValueAtTime(0.0001, now);
    const gameFactor = this.inGame ? 0.65 : 1;
    this.musicMasterGain.gain.linearRampToValueAtTime(
      Math.max(0.0001, this.userVolume * gameFactor * 0.42),
      now + fadeInSec
    );

    const localMatch = this.localTracks.find((t) => t.id === this.currentTrackId && t.url);
    if (localMatch?.url) {
      this.startLocalTrack(ctx, localMatch.url);
    } else {
      const id: BuiltInTrackId =
        this.currentTrackId === 'snowfall' || this.currentTrackId === 'new-year'
          ? this.currentTrackId
          : 'winter-night';
      this.startProceduralTrack(ctx, id);
    }
  }

  public pause(fadeOutSec = 0.45): void {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.ctx && this.musicMasterGain) {
      const now = this.ctx.currentTime;
      this.musicMasterGain.gain.cancelScheduledValues(now);
      this.musicMasterGain.gain.setValueAtTime(this.musicMasterGain.gain.value, now);
      this.musicMasterGain.gain.linearRampToValueAtTime(0.0001, now + fadeOutSec);
    }
    window.setTimeout(() => {
      if (!this.isPlaying) {
        this.stopGenerators();
      }
    }, Math.round(fadeOutSec * 1000) + 40);
  }

  public stop(): void {
    this.pause(0.25);
  }

  public switchTrack(trackId: string): void {
    this.currentTrackId = trackId;
    if (this.isPlaying) {
      void this.start(trackId, 0.9);
    }
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public readVisualizerLevels(bars = 5): number[] {
    if (!this.isPlaying || !this.analyser) {
      return Array(bars).fill(0.18);
    }
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    const out: number[] = [];
    for (let i = 0; i < bars; i++) {
      const idx = Math.min(data.length - 1, i * 3 + 1);
      out.push(Math.max(0.2, Math.min(1, data[idx] / 180)));
    }
    return out;
  }

  private startLocalTrack(ctx: AudioContext, url: string): void {
    if (!this.musicMasterGain) return;
    const audio = new Audio(url);
    audio.loop = true;
    audio.crossOrigin = 'anonymous';
    this.localAudioEl = audio;
    this.localMediaSource = ctx.createMediaElementSource(audio);
    this.localMediaSource.connect(this.musicMasterGain);
    audio.play().catch(() => {});
  }

  private startProceduralTrack(ctx: AudioContext, trackId: BuiltInTrackId): void {
    const pattern = TRACK_PATTERNS[trackId];
    this.stepIdx = 0;

    // Schedule gentle evolving steps with random organic variation
    const runStep = () => {
      if (!this.isPlaying || !this.ctx || !this.musicMasterGain) return;
      const step = this.stepIdx++;

      // Rotate warm pad chord every 8 steps
      if (step % 8 === 0) {
        const chordIdx = Math.floor(step / 8) % pattern.padChords.length;
        this.playPadChord(ctx, pattern.padChords[chordIdx], pattern.padWave, (pattern.tempoMs * 8) / 1000);
      }

      // Music-box melody note (probabilistic rest for calm breathing room)
      if (Math.random() > 0.28) {
        const scale = pattern.melodyScale;
        const noteFreq = scale[Math.floor(Math.random() * scale.length)];
        this.playMusicBoxNote(ctx, noteFreq, 0.22);
      }

      // Light sleigh-bell shimmer every few steps
      if (step % 4 === 2 && Math.random() > 0.35) {
        const bellFreq = pattern.shimmerFreqs[Math.floor(Math.random() * pattern.shimmerFreqs.length)];
        this.playShimmerBell(ctx, bellFreq);
      }
    };

    runStep();
    this.stepTimer = window.setInterval(runStep, pattern.tempoMs);
  }

  private playPadChord(ctx: AudioContext, freqs: number[], wave: OscillatorType, durationSec: number): void {
    if (!this.musicMasterGain) return;
    const now = ctx.currentTime;
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + Math.min(1.4, durationSec * 0.3));
      gain.gain.linearRampToValueAtTime(0.0001, now + durationSec + 0.4);

      osc.connect(gain);
      gain.connect(this.musicMasterGain!);
      osc.start(now);
      osc.stop(now + durationSec + 0.5);

      this.activePadOscs.push(osc);
      this.activePadGains.push(gain);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };
    });
  }

  private playMusicBoxNote(ctx: AudioContext, freq: number, vol: number): void {
    if (!this.musicMasterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.12;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.musicMasterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 1.55);
    overtone.stop(now + 1.55);
  }

  private playShimmerBell(ctx: AudioContext, freq: number): void {
    if (!this.musicMasterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(gain);
    gain.connect(this.musicMasterGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  private stopGenerators(): void {
    if (this.stepTimer !== null) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    this.activePadOscs.forEach((o) => {
      try {
        o.stop();
        o.disconnect();
      } catch {
        // ignore
      }
    });
    this.activePadGains.forEach((g) => {
      try {
        g.disconnect();
      } catch {
        // ignore
      }
    });
    this.activePadOscs = [];
    this.activePadGains = [];

    if (this.localAudioEl) {
      try {
        this.localAudioEl.pause();
        this.localAudioEl.src = '';
      } catch {
        // ignore
      }
      this.localAudioEl = null;
    }
    if (this.localMediaSource) {
      try {
        this.localMediaSource.disconnect();
      } catch {
        // ignore
      }
      this.localMediaSource = null;
    }
  }

  public dispose(): void {
    this.isPlaying = false;
    this.stopGenerators();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.musicMasterGain = null;
    this.duckGain = null;
    this.sfxMasterGain = null;
    this.convolver = null;
    this.analyser = null;
  }
}

export const musicEngine = new WinterMusicEngine();
