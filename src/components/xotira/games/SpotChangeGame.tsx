import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Emoji } from '../../Emoji';
import type { MemoryGameComponentProps } from '../memoryGameTypes';

const SYMBOL_POOL = ['🍎', '🚗', '🐶', '🌙', '⚽', '🎹', '🔔', '🧠', '⭐', '🏆', '🔥', '🎯', '🚀', '💎'];
const TOTAL_ROUNDS = 6;

interface RoundData {
  before: string[];
  after: string[];
  changedIdx: number;
  oldSymbol: string;
  newSymbol: string;
}

function buildRound(count: number): RoundData {
  const shuffled = [...SYMBOL_POOL].sort(() => Math.random() - 0.5);
  const before = shuffled.slice(0, count);
  const replacement = shuffled[count];
  const changedIdx = Math.floor(Math.random() * count);
  const after = [...before];
  after[changedIdx] = replacement;
  return {
    before,
    after,
    changedIdx,
    oldSymbol: before[changedIdx],
    newSymbol: replacement,
  };
}

export const SpotChangeGame: React.FC<MemoryGameComponentProps> = ({ session }) => {
  const baseCount = session.difficulty === 'easy' ? 4 : session.difficulty === 'hard' ? 8 : 6;
  const [round, setRound] = useState(1);
  const [data, setData] = useState<RoundData>(() => buildRound(baseCount));
  const [phase, setPhase] = useState<'observe' | 'blank' | 'guess'>('observe');
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const startRound = useCallback(
    (nextRound: number) => {
      const count = Math.min(9, baseCount + Math.floor((nextRound - 1) / 2));
      setData(buildRound(count));
      setPickedIdx(null);
      setPhase('observe');
      session.setStage(nextRound);
      session.setProgress(nextRound - 1, TOTAL_ROUNDS);
    },
    [baseCount, session]
  );

  useEffect(() => {
    if (session.isPaused) return;
    if (phase === 'observe') {
      const obsMs = session.difficulty === 'hard' ? 2000 : 2600;
      timerRef.current = window.setTimeout(() => setPhase('blank'), obsMs);
    } else if (phase === 'blank') {
      timerRef.current = window.setTimeout(() => setPhase('guess'), 700);
    }
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [phase, session.difficulty, session.isPaused]);

  const handleSelect = (idx: number) => {
    if (phase !== 'guess' || pickedIdx !== null || session.isPaused) return;
    setPickedIdx(idx);
    const ok = idx === data.changedIdx;
    if (ok) {
      session.registerCorrect(120 + round * 20);
    } else {
      session.registerWrong(
        {
          prompt: `${data.oldSymbol} → ${data.newSymbol} o'zgarishi`,
          userAnswer: data.after[idx],
          correctAnswer: data.newSymbol,
        },
        true
      );
    }
    timerRef.current = window.setTimeout(() => {
      if (round >= TOTAL_ROUNDS) {
        session.completeGame({ stageReached: round });
      } else {
        const nr = round + 1;
        setRound(nr);
        startRound(nr);
      }
    }, 750);
  };

  return (
    <div className="ios-glass-card rounded-3xl p-6 space-y-5 text-center">
      <div className="flex items-center justify-between text-xs text-white/75">
        <span>Bosqich {round}/{TOTAL_ROUNDS}</span>
        <span className="font-bold text-white">
          {phase === 'observe'
            ? 'Belgilar o‘rnini eslab qoling'
            : phase === 'blank'
            ? 'Yangilanmoqda...'
            : 'Qaysi belgi o‘zgardi?'}
        </span>
      </div>

      {phase === 'blank' ? (
        <div className="h-44 rounded-3xl ios-glass-subtle flex items-center justify-center text-sm text-white/60">
          Diqqat...
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3 max-w-[320px] mx-auto">
          {(phase === 'observe' ? data.before : data.after).map((sym, idx) => {
            const isPicked = pickedIdx === idx;
            const isCorrectSpot = pickedIdx !== null && idx === data.changedIdx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelect(idx)}
                disabled={phase !== 'guess' || pickedIdx !== null}
                aria-label={`Belgi ${idx + 1}: ${sym}`}
                className={`aspect-square min-h-[72px] rounded-2xl text-4xl flex items-center justify-center transition cursor-pointer ${
                  isCorrectSpot
                    ? 'bg-white text-black border-2 border-white shadow-[0_0_24px_rgba(255,255,255,0.7)]'
                    : isPicked
                    ? 'bg-red-500/30 border border-red-400'
                    : 'ios-glass-subtle hover:border-white/30'
                }`}
              >
                <Emoji symbol={sym} fontOnly />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
