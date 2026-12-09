import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playSimonPadTone } from '../../../lib/memoryAudio';
import type { MemoryGameComponentProps } from '../memoryGameTypes';

const MAX_ROUNDS = 5;

export const SequenceSimonGame: React.FC<MemoryGameComponentProps> = ({ session }) => {
  const padCount = session.difficulty === 'hard' ? 6 : 4;
  const initialSeqLen = session.difficulty === 'easy' ? 2 : 3;

  const [round, setRound] = useState(1);
  const [sequence, setSequence] = useState<number[]>(() =>
    Array.from({ length: initialSeqLen }, () => Math.floor(Math.random() * padCount))
  );
  const [phase, setPhase] = useState<'playback' | 'input' | 'wait'>('playback');
  const [litPad, setLitPad] = useState<number | null>(null);
  const [inputIdx, setInputIdx] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = () => {
    for (const t of timersRef.current) window.clearTimeout(t);
    timersRef.current = [];
  };

  const playSequence = useCallback(
    (seq: number[]) => {
      clearAllTimers();
      setPhase('playback');
      setInputIdx(0);
      const stepMs = session.difficulty === 'hard' ? 460 : 600;

      seq.forEach((pad, idx) => {
        const tOn = window.setTimeout(() => {
          setLitPad(pad);
          playSimonPadTone(pad, session.muted);
        }, 350 + idx * stepMs);

        const tOff = window.setTimeout(() => {
          setLitPad(null);
        }, 350 + idx * stepMs + Math.round(stepMs * 0.6));

        timersRef.current.push(tOn, tOff);
      });

      const tDone = window.setTimeout(() => {
        setLitPad(null);
        setPhase('input');
      }, 420 + seq.length * stepMs);
      timersRef.current.push(tDone);
    },
    [session.difficulty, session.muted]
  );

  useEffect(() => {
    if (session.isPaused) {
      clearAllTimers();
      return;
    }
    if (phase === 'playback') {
      playSequence(sequence);
    }
    return () => clearAllTimers();
  }, [phase, playSequence, sequence, session.isPaused]);

  const handlePadTap = (pad: number) => {
    if (phase !== 'input' || session.isPaused) return;
    setLitPad(pad);
    playSimonPadTone(pad, session.muted);
    const tOff = window.setTimeout(() => setLitPad(null), 180);
    timersRef.current.push(tOff);

    const expected = sequence[inputIdx];
    if (pad === expected) {
      const nextIdx = inputIdx + 1;
      setInputIdx(nextIdx);
      if (nextIdx >= sequence.length) {
        session.registerCorrect(130 + sequence.length * 20);
        session.setProgress(round, MAX_ROUNDS);
        setPhase('wait');
        const tNext = window.setTimeout(() => {
          if (round >= MAX_ROUNDS) {
            session.completeGame({ stageReached: round });
          } else {
            const nr = round + 1;
            setRound(nr);
            session.setStage(nr);
            setSequence((prev) => [...prev, Math.floor(Math.random() * padCount)]);
            setPhase('playback');
          }
        }, 650);
        timersRef.current.push(tNext);
      }
    } else {
      session.registerWrong(
        {
          prompt: `${round}-bosqich ketma-ketligi`,
          userAnswer: `${pad + 1}-tugma`,
          correctAnswer: `${expected + 1}-tugma`,
        },
        true
      );
      setPhase('wait');
      const tRetry = window.setTimeout(() => {
        setPhase('playback');
      }, 850);
      timersRef.current.push(tRetry);
    }
  };

  return (
    <div className="ios-glass-card rounded-3xl p-6 space-y-5">
      <div className="flex items-center justify-between text-xs text-white/75">
        <span>
          Bosqich {round}/{MAX_ROUNDS} · Uzunlik: <strong className="text-white font-mono-nums">{sequence.length}</strong>
        </span>
        <span className="font-bold text-white">
          {phase === 'playback' ? 'Kuzating...' : phase === 'input' ? 'Sizning navbat!' : 'Keyingi...'}
        </span>
      </div>

      <div className={`grid ${padCount === 6 ? 'grid-cols-3' : 'grid-cols-2'} gap-3`}>
        {Array.from({ length: padCount }).map((_, idx) => {
          const isLit = litPad === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handlePadTap(idx)}
              disabled={phase !== 'input'}
              aria-label={`Shisha tugma ${idx + 1}`}
              className={`aspect-square min-h-[88px] rounded-3xl flex flex-col items-center justify-center font-mono-nums font-extrabold text-lg transition-all cursor-pointer ${
                isLit
                  ? 'bg-white text-black scale-[0.98] shadow-[0_0_32px_rgba(255,255,255,0.75)]'
                  : 'ios-glass-subtle text-white/60 hover:text-white active:scale-[0.97]'
              }`}
            >
              <span>{idx + 1}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
