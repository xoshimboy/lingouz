import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Emoji } from '../../Emoji';
import type { MemoryGameComponentProps } from '../memoryGameTypes';

const NBACK_ITEMS = ['🧠', '⭐', '🍎', '🔔', '🌙', '⚡'];
const TOTAL_STEPS = 12;

export const NBackGame: React.FC<MemoryGameComponentProps> = ({ session }) => {
  const defaultN = session.difficulty === 'easy' ? 1 : session.difficulty === 'hard' ? 3 : 2;
  const [nStep, setNStep] = useState<1 | 2 | 3>(defaultN);

  const stream = useMemo(() => {
    const arr: string[] = [];
    for (let i = 0; i < TOTAL_STEPS; i++) {
      if (i >= nStep && Math.random() < 0.42) {
        arr.push(arr[i - nStep]);
      } else {
        arr.push(NBACK_ITEMS[Math.floor(Math.random() * NBACK_ITEMS.length)]);
      }
    }
    return arr;
  }, [nStep]);

  const [idx, setIdx] = useState(0);
  const [answered, setAnswered] = useState(false);
  const shownAtRef = useRef<number>(Date.now());
  const timerRef = useRef<number | null>(null);

  const currentSymbol = stream[idx];
  const canJudge = idx >= nStep;
  const isMatch = canJudge && stream[idx] === stream[idx - nStep];

  useEffect(() => {
    shownAtRef.current = Date.now();
    setAnswered(false);
    session.setProgress(idx, TOTAL_STEPS);
    session.setStage(idx + 1);
  }, [idx, session]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const advance = () => {
    if (idx + 1 >= TOTAL_STEPS) {
      session.completeGame({ stageReached: nStep });
    } else {
      setIdx((i) => i + 1);
    }
  };

  const handleNextWarmup = () => {
    if (session.isPaused || canJudge) return;
    advance();
  };

  const handleAnswer = (userSaysMatch: boolean) => {
    if (session.isPaused || !canJudge || answered) return;
    setAnswered(true);
    const reactionMs = Math.max(120, Math.min(8000, Date.now() - shownAtRef.current));
    if (userSaysMatch === isMatch) {
      session.registerCorrect(110, reactionMs);
    } else {
      session.registerWrong(
        {
          prompt: `${idx + 1}-qadam (${nStep}-back): ${stream[idx - nStep]} vs ${currentSymbol}`,
          userAnswer: userSaysMatch ? 'Bir xil' : 'Har xil',
          correctAnswer: isMatch ? 'Bir xil' : 'Har xil',
        },
        true
      );
    }
    timerRef.current = window.setTimeout(advance, 380);
  };

  return (
    <div className="ios-glass-card rounded-3xl p-6 space-y-5 text-center">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-white/70 font-mono-nums">
          Qadam {idx + 1}/{TOTAL_STEPS}
        </span>
        <div className="flex items-center gap-1">
          {([1, 2, 3] as const).map((n) => (
            <button
              key={n}
              type="button"
              disabled={idx > 0}
              onClick={() => {
                setNStep(n);
                setIdx(0);
              }}
              className={`min-h-[34px] px-2.5 rounded-full text-[11px] font-bold transition cursor-pointer disabled:opacity-50 ${
                nStep === n ? 'bg-white text-black' : 'ios-glass-subtle text-white/75'
              }`}
            >
              {n}-back
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-white/75">
        {canJudge
          ? `Hozirgi belgi ${nStep} qadam oldingi bilan bir xilmi?`
          : `Birinchi ${nStep} ta belgini eslab qoling...`}
      </p>

      <div className="w-36 h-36 mx-auto rounded-3xl ios-glass-subtle flex items-center justify-center text-6xl shadow-[0_0_30px_rgba(255,255,255,0.12)]">
        <Emoji symbol={currentSymbol} fontOnly />
      </div>

      {canJudge ? (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={answered}
            onClick={() => handleAnswer(true)}
            className="min-h-[52px] rounded-2xl bg-white text-black font-extrabold text-sm cursor-pointer active:scale-[0.97] transition"
          >
            Bir xil ✓
          </button>
          <button
            type="button"
            disabled={answered}
            onClick={() => handleAnswer(false)}
            className="min-h-[52px] rounded-2xl ios-glass-subtle border border-white/25 text-white font-extrabold text-sm cursor-pointer active:scale-[0.97] transition"
          >
            Har xil ✕
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleNextWarmup}
          className="w-full min-h-[48px] rounded-full bg-white text-black font-extrabold text-sm cursor-pointer"
        >
          Keyingi ({idx + 1}/{nStep})
        </button>
      )}
    </div>
  );
};
