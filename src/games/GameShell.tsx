import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CountUp } from '../components/CountUp';
import { Emoji } from '../components/Emoji';
import { finishGameSession, startGameSession } from '../lib/apiClient';
import { playSound, speakEnglish, triggerHaptic } from '../lib/audio';
import { calculateAccuracy, getDifficultyConfig } from '../lib/logic';
import { soundManager } from '../lib/soundManager';
import { useTelegramGameGuard } from '../lib/telegram';
import { useLingoStore } from '../store/useLingoStore';
import type { Achievement, Difficulty, MistakeItem } from '../types';
import type { GameRegistryEntry, GameSessionAPI } from './types';

interface GameShellProps {
  game: GameRegistryEntry;
  difficulty: Difficulty;
  isDailyBonus: boolean;
  onExit: () => void;
}

type ShellPhase = 'countdown' | 'playing' | 'paused' | 'confirm-exit' | 'result';

interface FloatingParticle {
  id: number;
  text: string;
  positive: boolean;
}

interface FrozenResult {
  score: number;
  xpEarned: number;
  winterBonusXp: number;
  coinsEarned: number;
  accuracy: number;
  won: boolean;
  stars: 0 | 1 | 2 | 3;
  durationSec: number;
  isNewHighScore: boolean;
  leveledUp: boolean;
  newLevel: string;
  newlyMasteredCount: number;
  unlockedAchievements: Achievement[];
  mistakes: MistakeItem[];
}

export const GameShell: React.FC<GameShellProps> = ({
  game,
  difficulty,
  isDailyBonus,
  onExit,
}) => {
  const diffConfig = getDifficultyConfig(difficulty);
  const muted = useLingoStore((s) => s.muted);
  const sfxEnabled = useLingoStore((s) => s.sfxEnabled);
  const sfxVolume = useLingoStore((s) => s.sfxVolume);
  const winterMode = useLingoStore((s) => s.winterMode);
  const winterBonusPct = useLingoStore((s) => s.serverMeta.winterBonusPct);
  const token = useLingoStore((s) => s.serverMeta.token);
  const toggleMuted = useLingoStore((s) => s.toggleMuted);
  const finishGame = useLingoStore((s) => s.finishGame);

  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [phase, setPhase] = useState<ShellPhase>(autostart ? 'playing' : 'countdown');
  const [countdownStep, setCountdownStep] = useState<number>(3);
  const [runKey, setRunKey] = useState(0);

  const [hearts, setHearts] = useState(diffConfig.lives);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [multiplier, setMultiplier] = useState(1);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [progress, setProgressState] = useState({ current: 0, total: 1 });
  const [flashState, setFlashState] = useState<'none' | 'correct' | 'wrong'>('none');
  const [comboPopup, setComboPopup] = useState<number | null>(null);
  const [particles, setParticles] = useState<FloatingParticle[]>([]);
  const [frozenResult, setFrozenResult] = useState<FrozenResult | null>(null);

  const correctCountRef = useRef(0);
  const totalCountRef = useRef(0);
  const mistakesRef = useRef<MistakeItem[]>([]);
  const wordOutcomesRef = useRef<Array<{ wordId: string; correct: boolean }>>([]);
  const submittedRef = useRef(false);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const heartsRef = useRef(diffConfig.lives);
  const elapsedRef = useRef(0);
  const tabHiddenRef = useRef(false);
  const sessionTokenRef = useRef<string | null>(null);
  const idempotencyKeyRef = useRef<string>('');

  const handleTgBack = useCallback(() => {
    if (phase === 'result') onExit();
    else setPhase('confirm-exit');
  }, [onExit, phase]);

  useTelegramGameGuard(phase !== 'result', handleTgBack);

  // Start server anti-cheat game session
  useEffect(() => {
    idempotencyKeyRef.current = `run-${game.id}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    sessionTokenRef.current = null;
    if (!token) return;
    let active = true;
    void startGameSession(token, {
      gameId: game.id,
      difficulty,
      isDailyBonus,
    }).then((res) => {
      if (active && res?.sessionToken) {
        sessionTokenRef.current = res.sessionToken;
      }
    });
    return () => {
      active = false;
    };
  }, [difficulty, game.id, isDailyBonus, runKey, token]);

  // Sync document.body.dataset.state
  useEffect(() => {
    const mapped =
      phase === 'playing'
        ? 'playing'
        : phase === 'paused' || phase === 'confirm-exit'
        ? 'paused'
        : phase === 'result'
        ? 'gameover'
        : 'title';
    document.body.dataset.state = mapped;
    return () => {
      delete document.body.dataset.state;
    };
  }, [phase]);

  // Countdown logic
  useEffect(() => {
    if (phase !== 'countdown') return;
    setCountdownStep(3);
    const t1 = setTimeout(() => setCountdownStep(2), 550);
    const t2 = setTimeout(() => setCountdownStep(1), 1100);
    const t3 = setTimeout(() => setCountdownStep(0), 1650);
    const t4 = setTimeout(() => setPhase('playing'), 2100);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [phase, runKey]);

  // Tab visibility pauses timer automatically
  useEffect(() => {
    const onVis = () => {
      tabHiddenRef.current = document.hidden;
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Game elapsed timer
  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = setInterval(() => {
      if (!tabHiddenRef.current) {
        elapsedRef.current += 1;
        setElapsedSec(elapsedRef.current);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  // Escape / P pause shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' ||
        (e.key.toLowerCase() === 'p' && document.activeElement?.tagName !== 'INPUT')
      ) {
        if (phase === 'playing') setPhase('paused');
        else if (phase === 'paused') setPhase('playing');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase]);

  const spawnParticle = useCallback((text: string, positive: boolean) => {
    const id = Date.now() + Math.random();
    setParticles((prev) => [...prev.slice(-4), { id, text, positive }]);
    setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.id !== id));
    }, 900);
  }, []);

  const finalizeGame = useCallback(
    (override?: { customCorrectCount?: number; customTotalCount?: number }) => {
      if (submittedRef.current) return;
      submittedRef.current = true;

      const finalCorrect = override?.customCorrectCount ?? correctCountRef.current;
      const finalTotal = Math.max(1, override?.customTotalCount ?? totalCountRef.current);
      const finalScore = scoreRef.current;
      const accuracy = calculateAccuracy(finalCorrect, finalTotal);
      const durationSec = Math.max(5, elapsedRef.current);

      const baseXp = Math.max(18, Math.round(finalScore / 14) + finalCorrect * 3);
      const dailyMult = isDailyBonus ? 2 : 1;
      const rawXp = Math.round(baseXp * diffConfig.multiplier * dailyMult);
      const coinsEarned =
        accuracy >= 60 && heartsRef.current > 0 ? Math.max(5, Math.round(rawXp / 8)) : 2;

      const outcome = finishGame({
        gameId: game.id,
        score: finalScore,
        xpEarned: rawXp,
        coinsEarned,
        correctCount: finalCorrect,
        totalCount: finalTotal,
        heartsLeft: heartsRef.current,
        durationSec,
        difficulty,
        wordOutcomes: wordOutcomesRef.current,
        isPronunciationGame: game.id === 'pronunciation-coach',
      });

      if (token && sessionTokenRef.current) {
        void finishGameSession(token, {
          sessionToken: sessionTokenRef.current,
          gameId: game.id,
          difficulty,
          isDailyBonus,
          score: finalScore,
          correctCount: finalCorrect,
          totalCount: finalTotal,
          heartsLeft: heartsRef.current,
          durationSec,
          wordOutcomes: wordOutcomesRef.current,
          idempotencyKey: idempotencyKeyRef.current,
        });
      }

      const stars: 0 | 1 | 2 | 3 = !outcome.won
        ? 0
        : accuracy >= 90
        ? 3
        : accuracy >= 75
        ? 2
        : 1;

      const effectiveSfxOn = sfxEnabled && !muted;

      if (outcome.won) {
        playSound('win', !effectiveSfxOn);
        void soundManager.playEventVoice(
          outcome.leveledUp ? 'levelUp' : 'win',
          { sfxEnabled: effectiveSfxOn, sfxVolume }
        );

        try {
          if (winterMode && typeof confetti.shapeFromText === 'function') {
            const snowShape = confetti.shapeFromText({ text: '❄️', scalar: 2 });
            const starShape = confetti.shapeFromText({ text: '⭐', scalar: 2 });
            confetti({
              particleCount: 70,
              spread: 80,
              origin: { y: 0.4 },
              shapes: [snowShape, starShape],
              colors: ['#E0F2FE', '#38BDF8', '#C8F53A', '#FACC15'],
            });
          } else {
            confetti({
              particleCount: 85,
              spread: 75,
              origin: { y: 0.4 },
              colors: ['#C8F53A', '#8B5CF6', '#38BDF8', '#FB923C'],
            });
          }
        } catch {
          confetti({
            particleCount: 75,
            spread: 70,
            origin: { y: 0.4 },
            colors: ['#C8F53A', '#38BDF8', '#FB923C'],
          });
        }
      } else {
        playSound('lose', !effectiveSfxOn);
        void soundManager.playEventVoice('lose', { sfxEnabled: effectiveSfxOn, sfxVolume });
      }

      setFrozenResult({
        score: finalScore,
        xpEarned: outcome.finalXpEarned,
        winterBonusXp: outcome.winterBonusXp,
        coinsEarned,
        accuracy,
        won: outcome.won,
        stars,
        durationSec,
        isNewHighScore: outcome.isNewHighScore,
        leveledUp: outcome.leveledUp,
        newLevel: outcome.newLevel,
        newlyMasteredCount: outcome.newlyMasteredCount,
        unlockedAchievements: outcome.unlockedAchievements,
        mistakes: mistakesRef.current,
      });
      setPhase('result');
    },
    [
      diffConfig.multiplier,
      difficulty,
      finishGame,
      game.id,
      isDailyBonus,
      muted,
      sfxEnabled,
      sfxVolume,
      token,
      winterMode,
    ]
  );

  const registerCorrect = useCallback(
    (basePoints: number, wordId?: string) => {
      if (submittedRef.current) return;
      correctCountRef.current += 1;
      totalCountRef.current += 1;
      if (wordId) {
        wordOutcomesRef.current.push({ wordId, correct: true });
      }

      const nextCombo = comboRef.current + 1;
      comboRef.current = nextCombo;
      const nextMult = Math.min(5, 1 + Math.floor(nextCombo / 3));
      const gained = Math.round(basePoints * nextMult * diffConfig.multiplier);
      scoreRef.current += gained;

      setCombo(nextCombo);
      setMultiplier(nextMult);
      setScore(scoreRef.current);

      const effectiveSfxOn = sfxEnabled && !muted;
      if (nextCombo > 0 && nextCombo % 3 === 0) {
        playSound('combo', !effectiveSfxOn);
        void soundManager.playEventVoice('combo', { sfxEnabled: effectiveSfxOn, sfxVolume });
        setComboPopup(nextMult);
        setTimeout(() => setComboPopup(null), 1000);
      } else {
        playSound('correct', !effectiveSfxOn);
        void soundManager.playEventVoice('correct', { sfxEnabled: effectiveSfxOn, sfxVolume });
      }

      spawnParticle(`+${gained}`, true);
      triggerHaptic(18);
      setFlashState('correct');
      setTimeout(() => setFlashState('none'), 260);
    },
    [diffConfig.multiplier, muted, sfxEnabled, sfxVolume, spawnParticle]
  );

  const registerWrong = useCallback(
    (mistake: MistakeItem, wordId?: string, deductHeart: boolean = true) => {
      if (submittedRef.current) return;
      totalCountRef.current += 1;
      mistakesRef.current = [...mistakesRef.current, mistake];
      if (wordId) {
        wordOutcomesRef.current.push({ wordId, correct: false });
      }

      comboRef.current = 0;
      setCombo(0);
      setMultiplier(1);
      const effectiveSfxOn = sfxEnabled && !muted;
      playSound('wrong', !effectiveSfxOn);
      void soundManager.playEventVoice('wrong', { sfxEnabled: effectiveSfxOn, sfxVolume });
      triggerHaptic([35, 30, 35]);
      spawnParticle("Noto'g'ri", false);
      setFlashState('wrong');
      setTimeout(() => setFlashState('none'), 320);

      if (deductHeart) {
        const nextHearts = Math.max(0, heartsRef.current - 1);
        heartsRef.current = nextHearts;
        setHearts(nextHearts);
        if (nextHearts === 0) {
          setTimeout(() => finalizeGame(), 420);
        }
      }
    },
    [finalizeGame, muted, sfxEnabled, sfxVolume, spawnParticle]
  );

  const setProgress = useCallback((current: number, total: number) => {
    const safeTotal = Math.max(1, total);
    setProgressState((prev) =>
      prev.current === current && prev.total === safeTotal
        ? prev
        : { current, total: safeTotal }
    );
  }, []);

  const handleRestart = () => {
    submittedRef.current = false;
    correctCountRef.current = 0;
    totalCountRef.current = 0;
    mistakesRef.current = [];
    wordOutcomesRef.current = [];
    scoreRef.current = 0;
    comboRef.current = 0;
    heartsRef.current = diffConfig.lives;
    elapsedRef.current = 0;

    setHearts(diffConfig.lives);
    setScore(0);
    setCombo(0);
    setMultiplier(1);
    setElapsedSec(0);
    setProgressState({ current: 0, total: 1 });
    setFrozenResult(null);
    setRunKey((k) => k + 1);
    setPhase(autostart ? 'playing' : 'countdown');
  };

  const sessionApi: GameSessionAPI = useMemo(
    () => ({
      difficulty,
      isDailyBonus,
      isPaused: phase !== 'playing',
      hearts,
      maxHearts: diffConfig.lives,
      score,
      combo,
      multiplier,
      elapsedSec: elapsedRef.current,
      registerCorrect,
      registerWrong,
      setProgress,
      completeGame: finalizeGame,
    }),
    [
      combo,
      diffConfig.lives,
      difficulty,
      finalizeGame,
      hearts,
      isDailyBonus,
      multiplier,
      phase,
      registerCorrect,
      registerWrong,
      score,
      setProgress,
    ]
  );

  const GameComponent = game.component;
  const progressPct = Math.min(
    100,
    Math.round((progress.current / Math.max(1, progress.total)) * 100)
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 18 }}
      transition={{ duration: 0.25 }}
      className="min-h-screen flex flex-col justify-between pb-6 pt-2"
    >
      {/* Top Game HUD */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              if (phase === 'result') onExit();
              else setPhase('confirm-exit');
            }}
            aria-label="O'yindan chiqish"
            className="w-11 h-11 rounded-2xl bg-[#1E2029] border border-white/[0.06] flex items-center justify-center text-white/80 hover:text-white active:scale-[0.94] transition cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={2} />
          </button>

          {/* Progress Bar */}
          <div className="flex-1 px-1">
            <div className="h-2.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#C8F53A] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMuted}
              aria-label={muted ? 'Ovozni yoqish' : "Ovozni o'chirish"}
              className="w-11 h-11 rounded-2xl bg-[#1E2029] border border-white/[0.06] flex items-center justify-center text-white/80 hover:text-white active:scale-[0.94] transition cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            {phase === 'playing' && (
              <button
                type="button"
                onClick={() => setPhase('paused')}
                aria-label="Pauza"
                className="w-11 h-11 rounded-2xl bg-[#1E2029] border border-white/[0.06] flex items-center justify-center text-white/80 hover:text-white active:scale-[0.94] transition cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Status Metrics Strip */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1" aria-label={`Jonlar: ${hearts}`}>
            {Array.from({ length: diffConfig.lives }).map((_, i) => (
              <motion.span
                key={i}
                animate={{ scale: i < hearts ? 1 : 0.75, opacity: i < hearts ? 1 : 0.2 }}
                className="text-base"
              >
                <Emoji symbol="❤️" />
              </motion.span>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs font-bold font-mono-nums">
            {combo >= 2 && (
              <motion.span
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                className="text-[#FB923C] flex items-center gap-1"
              >
                <Emoji symbol="🔥" /> x{multiplier}
              </motion.span>
            )}
            <span className="text-[#9CA3AF]">
              {Math.floor(elapsedSec / 60)}:{String(elapsedSec % 60).padStart(2, '0')}
            </span>
            <span className="text-[#C8F53A] text-sm">{score} ball</span>
          </div>
        </div>
      </div>

      {/* Feedback Flash Overlay & Floating XP Particles */}
      <div className="relative flex-1 flex flex-col mt-3">
        <AnimatePresence>
          {flashState !== 'none' && (
            <motion.div
              initial={{ opacity: 0.45 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
              className={`pointer-events-none fixed inset-0 z-30 ${
                flashState === 'correct' ? 'bg-[#C8F53A]/12' : 'bg-rose-500/18'
              }`}
              aria-hidden="true"
            />
          )}
        </AnimatePresence>

        <div className="pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-1">
          <AnimatePresence>
            {particles.map((p) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 10, scale: 0.85 }}
                animate={{ opacity: 1, y: -24, scale: 1 }}
                exit={{ opacity: 0, y: -42 }}
                className={`text-sm font-extrabold font-mono-nums ${
                  p.positive ? 'text-[#C8F53A]' : 'text-rose-400'
                }`}
              >
                {p.text}
              </motion.div>
            ))}
            {comboPopup && (
              <motion.div
                key={`combo-${comboPopup}`}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1.12 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="px-4 py-1.5 rounded-full bg-[#FB923C] text-[#14151C] text-xs font-extrabold shadow-lg"
              >
                🔥 Kombo x{comboPopup}!
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Active Game Content */}
        {phase === 'countdown' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-5">
            <div
              className={`w-24 h-24 rounded-3xl bg-gradient-to-br ${game.gradient} border border-white/10 flex items-center justify-center`}
            >
              <Emoji symbol={game.emoji} className="text-5xl" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-white">{game.title}</h2>
              <p className="text-xs text-[#9CA3AF] mt-1">
                {diffConfig.label} ({diffConfig.levelRangeLabel})
                {isDailyBonus ? ' · Kunlik x2 XP' : ''}
              </p>
            </div>
            <motion.div
              key={countdownStep}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1.1, opacity: 1 }}
              className="text-5xl font-extrabold text-[#C8F53A] font-mono-nums"
            >
              {countdownStep > 0 ? countdownStep : 'Boshlandi!'}
            </motion.div>
            <button
              type="button"
              data-start="true"
              onClick={() => setPhase('playing')}
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#2A2B35] text-white text-xs font-bold hover:text-[#C8F53A] cursor-pointer"
            >
              Darhol boshlash
            </button>
          </div>
        )}

        {(phase === 'playing' || phase === 'paused' || phase === 'confirm-exit') && (
          <motion.div
            key={runKey}
            animate={flashState === 'wrong' ? { x: [-6, 6, -4, 4, 0] } : { x: 0 }}
            transition={{ duration: 0.25 }}
            className="flex-1 flex flex-col"
          >
            <GameComponent session={sessionApi} />
          </motion.div>
        )}

        {/* Result Screen */}
        {phase === 'result' && frozenResult && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex flex-col justify-between space-y-5 py-2 relative"
          >
            {/* Falling level-up celebration pill */}
            {frozenResult.leveledUp && (
              <motion.div
                initial={{ opacity: 0, y: -32, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className="mx-auto px-4 py-2 rounded-full bg-[#38BDF8]/15 border border-[#38BDF8]/40 text-[#E0F2FE] text-xs font-extrabold flex items-center gap-2 shadow-lg"
              >
                <Snowflake className="w-4 h-4 text-[#38BDF8]" />
                <span>❄️ Yangi daraja! {frozenResult.newLevel} ochildi!</span>
              </motion.div>
            )}

            <div className="card-surface p-6 text-center space-y-4">
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-9 h-9 ${
                      s <= frozenResult.stars
                        ? 'text-[#C8F53A] fill-[#C8F53A]'
                        : 'text-white/15'
                    }`}
                  />
                ))}
              </div>

              <div>
                <h2 className="text-2xl font-extrabold text-white">
                  {frozenResult.won ? 'Ajoyib g‘alaba! 🎉' : "Keyingi safar omad! 💪"}
                </h2>
                {frozenResult.isNewHighScore && frozenResult.score > 0 && (
                  <p className="text-sm font-bold text-[#FB923C] mt-1">
                    Yangi rekord! 🏆
                  </p>
                )}
                {winterMode && frozenResult.winterBonusXp > 0 && (
                  <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#38BDF8]/15 border border-[#38BDF8]/35 text-[#E0F2FE] text-xs font-bold">
                    <span>
                      ❄️ +{winterBonusPct}% qishki bonus (+{frozenResult.winterBonusXp} XP)
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-left">
                <div className="bg-[#14151C] rounded-2xl p-3.5 border border-white/[0.04]">
                  <span className="text-[11px] text-[#9CA3AF]">Umumiy ball</span>
                  <div className="text-xl font-extrabold text-white font-mono-nums mt-0.5">
                    <CountUp value={frozenResult.score} />
                  </div>
                </div>
                <div className="bg-[#14151C] rounded-2xl p-3.5 border border-white/[0.04]">
                  <span className="text-[11px] text-[#9CA3AF]">Olingan XP</span>
                  <div className="text-xl font-extrabold text-[#C8F53A] font-mono-nums mt-0.5">
                    +<CountUp value={frozenResult.xpEarned} /> XP
                  </div>
                </div>
                <div className="bg-[#14151C] rounded-2xl p-3.5 border border-white/[0.04]">
                  <span className="text-[11px] text-[#9CA3AF]">Aniqlik</span>
                  <div className="text-xl font-extrabold text-[#38BDF8] font-mono-nums mt-0.5">
                    {frozenResult.accuracy}%
                  </div>
                </div>
                <div className="bg-[#14151C] rounded-2xl p-3.5 border border-white/[0.04]">
                  <span className="text-[11px] text-[#9CA3AF]">Vaqt & Tanga</span>
                  <div className="text-base font-extrabold text-[#FB923C] font-mono-nums mt-1">
                    {frozenResult.durationSec}s · +{frozenResult.coinsEarned} 💎
                  </div>
                </div>
              </div>

              {frozenResult.newlyMasteredCount > 0 && (
                <p className="text-xs font-bold text-[#8B5CF6]">
                  +{frozenResult.newlyMasteredCount} ta yangi so‘z to‘liq o‘zlashtirildi! 📚
                </p>
              )}

              {frozenResult.unlockedAchievements.length > 0 && (
                <div className="bg-[#C8F53A]/10 border border-[#C8F53A]/30 rounded-2xl p-3 text-xs text-[#C8F53A] font-bold">
                  Yangi yutuq:{' '}
                  {frozenResult.unlockedAchievements
                    .map((a) => `${a.emoji} ${a.title}`)
                    .join(', ')}
                </div>
              )}
            </div>

            {frozenResult.mistakes.length > 0 && (
              <div className="card-surface p-4 space-y-2.5">
                <h3 className="text-sm font-bold text-white">
                  Xatolarni ko‘rib chiqish ({frozenResult.mistakes.length})
                </h3>
                <div className="space-y-2 max-h-48 overflow-y-auto no-scrollbar">
                  {frozenResult.mistakes.map((m, idx) => (
                    <div
                      key={idx}
                      className="bg-[#14151C] rounded-2xl p-3 border border-white/[0.04] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{m.prompt}</p>
                        <p className="text-[11px] text-rose-400 truncate">
                          Sizning javob: {m.userAnswer || '—'}
                        </p>
                        <p className="text-[11px] text-[#C8F53A] truncate">
                          To‘g‘ri: {m.correctAnswer}
                        </p>
                      </div>
                      {m.audioText && (
                        <button
                          type="button"
                          onClick={() => speakEnglish(m.audioText!)}
                          aria-label={`${m.audioText} talaffuzini tinglash`}
                          className="w-10 h-10 rounded-xl bg-[#2A2B35] flex items-center justify-center text-white shrink-0 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onExit}
                className="min-h-[48px] rounded-full bg-[#1E2029] border border-white/10 text-white font-bold text-sm active:scale-[0.96] transition cursor-pointer"
              >
                Chiqish
              </button>
              <button
                type="button"
                data-start="true"
                onClick={handleRestart}
                className="min-h-[48px] rounded-full bg-[#C8F53A] text-[#14151C] font-extrabold text-sm flex items-center justify-center gap-2 active:scale-[0.96] transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Qayta o‘ynash</span>
              </button>
            </div>
          </motion.div>
        )}
      </div>

      {/* Pause Modal */}
      <AnimatePresence>
        {phase === 'paused' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-5"
          >
            <div className="card-surface p-6 max-w-xs w-full text-center space-y-4">
              <h2 className="text-xl font-extrabold text-white">O‘yin pauzada</h2>
              <p className="text-xs text-[#9CA3AF]">
                Davom etishga tayyor bo‘lganingizda tugmani bosing.
              </p>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setPhase('playing')}
                  className="w-full min-h-[46px] rounded-full bg-[#C8F53A] text-[#14151C] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Davom etish</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="w-full min-h-[46px] rounded-full bg-[#2A2B35] text-white font-bold text-sm cursor-pointer"
                >
                  Qayta boshlash
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="w-full min-h-[46px] rounded-full bg-transparent text-[#9CA3AF] font-semibold text-sm cursor-pointer"
                >
                  Chiqish
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirm Exit Modal */}
      <AnimatePresence>
        {phase === 'confirm-exit' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-5"
          >
            <div className="card-surface p-6 max-w-xs w-full text-center space-y-4">
              <h2 className="text-lg font-extrabold text-white">O‘yindan chiqasizmi?</h2>
              <p className="text-xs text-[#9CA3AF]">
                Hozir chiqsangiz joriy o‘yin natijasi saqlanmaydi.
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setPhase('playing')}
                  className="flex-1 min-h-[44px] rounded-full bg-[#2A2B35] text-white font-bold text-sm cursor-pointer"
                >
                  Qolish
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="flex-1 min-h-[44px] rounded-full bg-rose-500 text-white font-bold text-sm cursor-pointer"
                >
                  Chiqish
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
