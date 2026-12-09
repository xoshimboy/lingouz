import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Pause, Play, RotateCcw, Star, Volume2, VolumeX, X } from 'lucide-react';
import { Emoji } from '../Emoji';
import { finishMemorySession, startMemorySession } from '../../lib/apiClient';
import { cleanupMemoryAudio, playMemorySfx } from '../../lib/memoryAudio';
import {
  evaluateMemoryFinish,
  getMemoryDifficultyLabel,
} from '../../lib/memoryLogic';
import { useLingoStore } from '../../store/useLingoStore';
import type {
  MemoryDifficulty,
  MemoryGameMeta,
  MemoryMistakeItem,
  MemoryResultItem,
} from '../../types/memory';
import type { MemoryGameComponentProps, MemoryGameSessionAPI } from './memoryGameTypes';

interface MemoryGameShellProps {
  game: MemoryGameMeta;
  difficulty: MemoryDifficulty;
  Component: React.FC<MemoryGameComponentProps>;
  onExit: () => void;
}

type ShellPhase = 'countdown' | 'playing' | 'paused' | 'confirm-exit' | 'result';

interface FrozenMemoryResult {
  score: number;
  accuracy: number;
  durationSec: number;
  won: boolean;
  stars: 0 | 1 | 2 | 3;
  xpEarned: number;
  isNewRecord: boolean;
  nextAdaptive?: MemoryDifficulty;
  mistakes: MemoryMistakeItem[];
}

const MAX_HEARTS = 3;

export const MemoryGameShell: React.FC<MemoryGameShellProps> = ({
  game,
  difficulty,
  Component,
  onExit,
}) => {
  const token = useLingoStore((s) => s.serverMeta.token);
  const muted = useLingoStore((s) => s.muted);
  const sfxEnabled = useLingoStore((s) => s.sfxEnabled);
  const toggleMuted = useLingoStore((s) => s.toggleMuted);
  const personalRecords = useLingoStore((s) => s.memoryStats.personalRecords);
  const recordMemoryLocalFallback = useLingoStore((s) => s.recordMemoryLocalFallback);

  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [phase, setPhase] = useState<ShellPhase>(autostart ? 'playing' : 'countdown');
  const [countdownStep, setCountdownStep] = useState(3);
  const [runKey, setRunKey] = useState(0);
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [score, setScore] = useState(0);
  const [stage, setStageState] = useState(1);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [progress, setProgressState] = useState({ current: 0, total: 1 });
  const [flash, setFlash] = useState<'none' | 'correct' | 'wrong'>('none');
  const [frozen, setFrozen] = useState<FrozenMemoryResult | null>(null);

  const correctRef = useRef(0);
  const totalRef = useRef(0);
  const scoreRef = useRef(0);
  const heartsRef = useRef(MAX_HEARTS);
  const stageRef = useRef(1);
  const elapsedRef = useRef(0);
  const reactionSumRef = useRef(0);
  const reactionCountRef = useRef(0);
  const mistakesRef = useRef<MemoryMistakeItem[]>([]);
  const submittedRef = useRef(false);
  const sessionTokenRef = useRef<string | null>(null);
  const idempotencyKeyRef = useRef('');

  const effectiveMuted = muted || !sfxEnabled;
  const prevHighScore = personalRecords[game.id]?.highScore || 0;

  useEffect(() => {
    idempotencyKeyRef.current = `mrun-${game.id}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    sessionTokenRef.current = null;
    if (!token) return;
    let active = true;
    void startMemorySession(token, { gameId: game.id, difficulty }).then((st) => {
      if (active && st) sessionTokenRef.current = st;
    });
    return () => {
      active = false;
    };
  }, [difficulty, game.id, runKey, token]);

  useEffect(() => {
    return () => cleanupMemoryAudio();
  }, []);

  // Countdown 3-2-1
  useEffect(() => {
    if (phase !== 'countdown') return;
    setCountdownStep(3);
    playMemorySfx('tick', effectiveMuted);
    const t1 = window.setTimeout(() => {
      setCountdownStep(2);
      playMemorySfx('tick', effectiveMuted);
    }, 550);
    const t2 = window.setTimeout(() => {
      setCountdownStep(1);
      playMemorySfx('tick', effectiveMuted);
    }, 1100);
    const t3 = window.setTimeout(() => setPhase('playing'), 1650);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [phase, runKey, effectiveMuted]);

  // Auto-pause when tab becomes hidden
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && phase === 'playing') {
        setPhase('paused');
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [phase]);

  // Elapsed timer while playing
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      elapsedRef.current += 1;
      setElapsedSec(elapsedRef.current);
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  // Escape pauses game
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (phase === 'playing') setPhase('paused');
        else if (phase === 'paused') setPhase('playing');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  const completeGame = useCallback(
    (override?: {
      correctCount?: number;
      totalCount?: number;
      avgReactionMs?: number;
      stageReached?: number;
    }) => {
      if (submittedRef.current) return;
      submittedRef.current = true;

      const finalCorrect = override?.correctCount ?? correctRef.current;
      const finalTotal = Math.max(1, override?.totalCount ?? totalRef.current);
      const durationSec = Math.max(2, elapsedRef.current);
      const stageReached = override?.stageReached ?? stageRef.current;
      const avgReactionMs =
        override?.avgReactionMs ??
        (reactionCountRef.current > 0
          ? Math.round(reactionSumRef.current / reactionCountRef.current)
          : undefined);

      const evaluated = evaluateMemoryFinish({
        difficulty,
        correctCount: finalCorrect,
        totalCount: finalTotal,
        heartsLeft: heartsRef.current,
        durationSec,
        stageReached,
        rawScore: scoreRef.current,
      });

      playMemorySfx(evaluated.won ? 'win' : 'lose', effectiveMuted);

      const fallbackRecord: MemoryResultItem = {
        id: `local-${Date.now()}`,
        userId: 'local',
        gameId: game.id,
        difficulty,
        memoryType: game.memoryType,
        score: evaluated.score,
        accuracy: evaluated.accuracy,
        durationSec,
        heartsLeft: heartsRef.current,
        stageReached,
        avgReactionMs,
        won: evaluated.won,
        stars: evaluated.stars,
        xpEarned: evaluated.xpEarned,
        createdAt: new Date().toISOString(),
      };

      if (token) {
        void finishMemorySession(token, {
          sessionToken: sessionTokenRef.current,
          gameId: game.id,
          difficulty,
          correctCount: finalCorrect,
          totalCount: finalTotal,
          heartsLeft: heartsRef.current,
          durationSec,
          stageReached,
          avgReactionMs,
          score: evaluated.score,
          idempotencyKey: idempotencyKeyRef.current,
        }).then((res) => {
          if (res?.result) {
            setFrozen((prev) =>
              prev
                ? {
                    ...prev,
                    score: res.result!.score,
                    accuracy: res.result!.accuracy,
                    won: res.result!.won,
                    stars: res.result!.stars,
                    xpEarned: res.result!.xpEarned,
                    isNewRecord: res.result!.score > prevHighScore && res.result!.score > 0,
                    nextAdaptive: res.stats?.adaptiveDifficulty?.[game.id],
                  }
                : prev
            );
          } else {
            recordMemoryLocalFallback(fallbackRecord);
          }
        });
      } else {
        recordMemoryLocalFallback(fallbackRecord);
      }

      setFrozen({
        score: evaluated.score,
        accuracy: evaluated.accuracy,
        durationSec,
        won: evaluated.won,
        stars: evaluated.stars,
        xpEarned: evaluated.xpEarned,
        isNewRecord: evaluated.score > prevHighScore && evaluated.score > 0,
        mistakes: mistakesRef.current,
      });
      setPhase('result');
    },
    [
      difficulty,
      effectiveMuted,
      game.id,
      game.memoryType,
      prevHighScore,
      recordMemoryLocalFallback,
      token,
    ]
  );

  const registerCorrect = useCallback(
    (points = 100, reactionMs?: number) => {
      if (submittedRef.current) return;
      correctRef.current += 1;
      totalRef.current += 1;
      scoreRef.current += points;
      if (typeof reactionMs === 'number' && reactionMs > 0) {
        reactionSumRef.current += reactionMs;
        reactionCountRef.current += 1;
      }
      setScore(scoreRef.current);
      playMemorySfx('correct', effectiveMuted);
      setFlash('correct');
      window.setTimeout(() => setFlash('none'), 240);
    },
    [effectiveMuted]
  );

  const registerWrong = useCallback(
    (mistake: MemoryMistakeItem, deductHeart = true) => {
      if (submittedRef.current) return;
      totalRef.current += 1;
      mistakesRef.current = [...mistakesRef.current, mistake];
      playMemorySfx('wrong', effectiveMuted);
      setFlash('wrong');
      window.setTimeout(() => setFlash('none'), 280);

      if (deductHeart) {
        const nextHearts = Math.max(0, heartsRef.current - 1);
        heartsRef.current = nextHearts;
        setHearts(nextHearts);
        if (nextHearts === 0) {
          window.setTimeout(() => completeGame(), 360);
        }
      }
    },
    [completeGame, effectiveMuted]
  );

  const setProgress = useCallback((current: number, total: number) => {
    const safeTotal = Math.max(1, total);
    setProgressState((prev) =>
      prev.current === current && prev.total === safeTotal
        ? prev
        : { current, total: safeTotal }
    );
  }, []);

  const setStage = useCallback((nextStage: number) => {
    stageRef.current = nextStage;
    setStageState(nextStage);
  }, []);

  const handleRestart = () => {
    submittedRef.current = false;
    correctRef.current = 0;
    totalRef.current = 0;
    scoreRef.current = 0;
    heartsRef.current = MAX_HEARTS;
    stageRef.current = 1;
    elapsedRef.current = 0;
    reactionSumRef.current = 0;
    reactionCountRef.current = 0;
    mistakesRef.current = [];
    setHearts(MAX_HEARTS);
    setScore(0);
    setStageState(1);
    setElapsedSec(0);
    setProgressState({ current: 0, total: 1 });
    setFrozen(null);
    setRunKey((k) => k + 1);
    setPhase(autostart ? 'playing' : 'countdown');
  };

  const sessionApi: MemoryGameSessionAPI = useMemo(
    () => ({
      difficulty,
      isPaused: phase !== 'playing',
      muted: effectiveMuted,
      hearts,
      maxHearts: MAX_HEARTS,
      score,
      stage,
      registerCorrect,
      registerWrong,
      setProgress,
      setStage,
      completeGame,
    }),
    [
      completeGame,
      difficulty,
      effectiveMuted,
      hearts,
      phase,
      registerCorrect,
      registerWrong,
      score,
      setProgress,
      setStage,
      stage,
    ]
  );

  const progressPct = Math.min(
    100,
    Math.round((progress.current / Math.max(1, progress.total)) * 100)
  );

  return (
    <div className="ios-glass-canvas fixed inset-0 z-[60] overflow-y-auto text-white">
      <div className="max-w-[540px] mx-auto min-h-screen px-4 py-3 flex flex-col justify-between">
        {/* Top HUD */}
        <header className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => (phase === 'result' ? onExit() : setPhase('confirm-exit'))}
              aria-label="Xotira o'yinidan chiqish"
              className="w-11 h-11 rounded-2xl ios-glass-subtle flex items-center justify-center text-white/85 hover:text-white active:scale-[0.95] transition cursor-pointer"
            >
              <X className="w-5 h-5" strokeWidth={2} />
            </button>

            <div className="flex-1 px-1">
              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleMuted}
                aria-label={effectiveMuted ? 'Ovozni yoqish' : "Ovozni o'chirish"}
                className="w-11 h-11 rounded-2xl ios-glass-subtle flex items-center justify-center text-white/85 hover:text-white active:scale-[0.95] transition cursor-pointer"
              >
                {effectiveMuted ? (
                  <VolumeX className="w-4 h-4" strokeWidth={2} />
                ) : (
                  <Volume2 className="w-4 h-4" strokeWidth={2} />
                )}
              </button>
              {phase === 'playing' && (
                <button
                  type="button"
                  onClick={() => setPhase('paused')}
                  aria-label="Pauza"
                  className="w-11 h-11 rounded-2xl ios-glass-subtle flex items-center justify-center text-white/85 hover:text-white active:scale-[0.95] transition cursor-pointer"
                >
                  <Pause className="w-4 h-4" strokeWidth={2} />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between px-1 text-xs">
            <div className="flex items-center gap-1" aria-label={`Jonlar: ${hearts}`}>
              {Array.from({ length: MAX_HEARTS }).map((_, idx) => (
                <span
                  key={idx}
                  className={`text-base transition-opacity ${
                    idx < hearts ? 'opacity-100' : 'opacity-20 grayscale'
                  }`}
                >
                  <Emoji symbol="❤️" fontOnly />
                </span>
              ))}
            </div>

            <div className="flex items-center gap-3 font-mono-nums font-bold">
              <span className="text-white/60">
                Bosqich {stage} · {getMemoryDifficultyLabel(difficulty)}
              </span>
              <span className="text-white/75">
                {Math.floor(elapsedSec / 60)}:{String(elapsedSec % 60).padStart(2, '0')}
              </span>
              <span className="text-white text-sm">{score} ball</span>
            </div>
          </div>
        </header>

        {/* Flash Feedback */}
        <AnimatePresence>
          {flash !== 'none' && (
            <motion.div
              initial={{ opacity: 0.35 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className={`pointer-events-none fixed inset-0 z-30 ${
                flash === 'correct' ? 'bg-white/10' : 'bg-red-500/15'
              }`}
              aria-hidden="true"
            />
          )}
        </AnimatePresence>

        {/* Body */}
        <div className="flex-1 flex flex-col justify-center py-4">
          {phase === 'countdown' && (
            <div className="ios-glass-card rounded-3xl p-8 text-center space-y-5">
              <div className="w-20 h-20 mx-auto rounded-3xl ios-glass-subtle flex items-center justify-center text-5xl">
                <Emoji symbol={game.emoji} fontOnly />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-extrabold text-white">{game.title}</h2>
                <p className="text-xs text-white/65">{game.shortDesc}</p>
              </div>
              <div className="text-5xl font-extrabold font-mono-nums text-white">
                {countdownStep}
              </div>
              <button
                type="button"
                data-start="true"
                onClick={() => setPhase('playing')}
                className="min-h-[44px] px-6 rounded-full bg-white text-black font-bold text-xs cursor-pointer active:scale-[0.97] transition"
              >
                Darhol boshlash
              </button>
            </div>
          )}

          {(phase === 'playing' || phase === 'paused' || phase === 'confirm-exit') && (
            <div key={runKey} className="w-full">
              <Component session={sessionApi} game={game} />
            </div>
          )}

          {phase === 'result' && frozen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
            >
              <div className="ios-glass-card rounded-3xl p-6 text-center space-y-4">
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-8 h-8 ${
                        s <= frozen.stars
                          ? 'text-white fill-white drop-shadow-[0_0_10px_rgba(255,255,255,0.65)]'
                          : 'text-white/20'
                      }`}
                      strokeWidth={2}
                    />
                  ))}
                </div>

                <div>
                  <h2 className="text-2xl font-extrabold text-white flex items-center justify-center gap-2">
                    <span>{frozen.won ? 'Ajoyib natija!' : 'Mashq yakunlandi'}</span>
                    <Emoji symbol={frozen.won ? '🏆' : '🧠'} fontOnly />
                  </h2>
                  {frozen.isNewRecord && (
                    <p className="text-xs font-bold text-white mt-1 inline-flex items-center gap-1">
                      <span>Yangi shaxsiy rekord!</span>
                      <Emoji symbol="🏆" fontOnly />
                    </p>
                  )}
                  {frozen.nextAdaptive && frozen.nextAdaptive !== difficulty && (
                    <p className="text-xs text-white/75 mt-1">
                      Keyingi tavsiya etilgan daraja:{' '}
                      <strong className="text-white">
                        {getMemoryDifficultyLabel(frozen.nextAdaptive)}
                      </strong>
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-left">
                  <div className="ios-glass-subtle rounded-2xl p-3.5">
                    <div className="text-[11px] text-white/60">Ball</div>
                    <div className="text-xl font-extrabold font-mono-nums text-white mt-0.5">
                      {frozen.score}
                    </div>
                  </div>
                  <div className="ios-glass-subtle rounded-2xl p-3.5">
                    <div className="text-[11px] text-white/60">Aniqlik</div>
                    <div className="text-xl font-extrabold font-mono-nums text-white mt-0.5">
                      {frozen.accuracy}%
                    </div>
                  </div>
                  <div className="ios-glass-subtle rounded-2xl p-3.5">
                    <div className="text-[11px] text-white/60">Vaqt</div>
                    <div className="text-lg font-extrabold font-mono-nums text-white mt-0.5">
                      {frozen.durationSec}s
                    </div>
                  </div>
                  <div className="ios-glass-subtle rounded-2xl p-3.5">
                    <div className="text-[11px] text-white/60">Mukofot</div>
                    <div className="text-lg font-extrabold font-mono-nums text-white mt-0.5">
                      +{frozen.xpEarned} XP
                    </div>
                  </div>
                </div>
              </div>

              {frozen.mistakes.length > 0 && (
                <div className="ios-glass-card rounded-3xl p-4 space-y-2.5">
                  <h3 className="text-sm font-bold text-white">
                    Xatolar ro‘yxati ({frozen.mistakes.length})
                  </h3>
                  <div className="space-y-2 max-h-44 overflow-y-auto no-scrollbar">
                    {frozen.mistakes.map((m, idx) => (
                      <div key={idx} className="ios-glass-subtle rounded-2xl p-3 text-xs space-y-0.5">
                        <div className="font-bold text-white">{m.prompt}</div>
                        <div className="text-white/55">Sizning javob: {m.userAnswer || '—'}</div>
                        <div className="text-white font-semibold">To‘g‘ri: {m.correctAnswer}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onExit}
                  className="min-h-[48px] rounded-full ios-glass-subtle text-white font-bold text-sm cursor-pointer active:scale-[0.97] transition"
                >
                  Chiqish
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="min-h-[48px] rounded-full bg-white text-black font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.97] transition"
                >
                  <RotateCcw className="w-4 h-4" strokeWidth={2} />
                  <span>Qayta o‘ynash</span>
                </button>
              </div>
            </motion.div>
          )}
        </div>

        <div className="h-2" />
      </div>

      {/* Pause Modal */}
      {phase === 'paused' && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-5">
          <div className="ios-glass-card rounded-3xl p-6 max-w-xs w-full text-center space-y-4">
            <h2 className="text-xl font-extrabold text-white">Pauza</h2>
            <p className="text-xs text-white/65">Tayyor bo‘lganingizda davom eting.</p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setPhase('playing')}
                className="w-full min-h-[46px] rounded-full bg-white text-black font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" strokeWidth={2} />
                <span>Davom etish</span>
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="w-full min-h-[46px] rounded-full ios-glass-subtle text-white font-bold text-sm cursor-pointer"
              >
                Qayta boshlash
              </button>
              <button
                type="button"
                onClick={onExit}
                className="w-full min-h-[44px] rounded-full text-white/60 text-sm font-semibold cursor-pointer"
              >
                Chiqish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Exit Modal */}
      {phase === 'confirm-exit' && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-5">
          <div className="ios-glass-card rounded-3xl p-6 max-w-xs w-full text-center space-y-4">
            <h2 className="text-lg font-extrabold text-white">O‘yindan chiqasizmi?</h2>
            <p className="text-xs text-white/65">
              Hozir chiqsangiz joriy o‘yin natijasi saqlanmaydi.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setPhase('playing')}
                className="flex-1 min-h-[44px] rounded-full ios-glass-subtle text-white font-bold text-sm cursor-pointer"
              >
                Qolish
              </button>
              <button
                type="button"
                onClick={onExit}
                className="flex-1 min-h-[44px] rounded-full bg-white text-black font-bold text-sm cursor-pointer"
              >
                Chiqish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
