import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playMemorySfx } from '../../../lib/memoryAudio';
import type { MemoryGameComponentProps } from '../memoryGameTypes';

const TOTAL_STAGES = 5;

function pickPattern(gridSize: number, count: number): number[] {
  const total = gridSize * gridSize;
  const indices = Array.from({ length: total }, (_, i) => i);
  return indices.sort(() => Math.random() - 0.5).slice(0, count);
}

export const GridPatternGame: React.FC<MemoryGameComponentProps> = ({ session }) => {
  const baseGrid = session.difficulty === 'easy' ? 3 : session.difficulty === 'hard' ? 4 : 3;
  const [stage, setStage] = useState(1);
  const gridSize = Math.min(6, baseGrid + Math.floor(stage / 2));
  const targetCount = Math.min(gridSize * gridSize - 2, 3 + stage + (session.difficulty === 'hard' ? 1 : 0));

  const [targets, setTargets] = useState<number[]>(() => pickPattern(gridSize, targetCount));
  const [picked, setPicked] = useState<number[]>([]);
  const [wrongCells, setWrongCells] = useState<number[]>([]);
  const [phase, setPhase] = useState<'show' | 'recall' | 'feedback'>('show');
  const timerRef = useRef<number | null>(null);

  const setupStage = useCallback(
    (nextStage: number) => {
      const nextGrid = Math.min(6, baseGrid + Math.floor(nextStage / 2));
      const nextCount = Math.min(
        nextGrid * nextGrid - 2,
        3 + nextStage + (session.difficulty === 'hard' ? 1 : 0)
      );
      setTargets(pickPattern(nextGrid, nextCount));
      setPicked([]);
      setWrongCells([]);
      setPhase('show');
      session.setStage(nextStage);
      session.setProgress(nextStage - 1, TOTAL_STAGES);
    },
    [baseGrid, session]
  );

  useEffect(() => {
    if (phase !== 'show' || session.isPaused) return;
    const ms = session.difficulty === 'hard' ? 1300 : 1800;
    timerRef.current = window.setTimeout(() => {
      setPhase('recall');
    }, ms);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [phase, session.difficulty, session.isPaused]);

  const handleCellTap = (idx: number) => {
    if (phase !== 'recall' || session.isPaused) return;
    if (picked.includes(idx) || wrongCells.includes(idx)) return;

    if (targets.includes(idx)) {
      playMemorySfx('flip', session.muted);
      const nextPicked = [...picked, idx];
      setPicked(nextPicked);
      if (nextPicked.length === targets.length) {
        session.registerCorrect(120 + stage * 25);
        setPhase('feedback');
        timerRef.current = window.setTimeout(() => {
          if (stage >= TOTAL_STAGES) {
            session.completeGame({ stageReached: stage });
          } else {
            const ns = stage + 1;
            setStage(ns);
            setupStage(ns);
          }
        }, 700);
      }
    } else {
      setWrongCells((prev) => [...prev, idx]);
      session.registerWrong(
        {
          prompt: `${gridSize}x${gridSize} setka katak joylashuvi`,
          userAnswer: `${idx + 1}-katak`,
          correctAnswer: 'Yorqin kataklardan biri',
        },
        true
      );
    }
  };

  return (
    <div className="ios-glass-card rounded-3xl p-5 space-y-4">
      <div className="flex items-center justify-between text-xs text-white/75">
        <span>
          Bosqich {stage}/{TOTAL_STAGES} · {gridSize}×{gridSize}
        </span>
        <span className="font-bold text-white">
          {phase === 'show'
            ? 'Yongan kataklarni eslang'
            : `Topildi: ${picked.length}/${targets.length}`}
        </span>
      </div>

      <div
        className="grid gap-2 mx-auto max-w-[340px]"
        style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: gridSize * gridSize }).map((_, idx) => {
          const isTarget = targets.includes(idx);
          const isLit = phase === 'show' ? isTarget : picked.includes(idx);
          const isWrong = wrongCells.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleCellTap(idx)}
              disabled={phase !== 'recall'}
              aria-label={`Katak ${idx + 1}`}
              className={`aspect-square min-h-[44px] rounded-xl transition-all cursor-pointer ${
                isLit
                  ? 'bg-white border border-white shadow-[0_0_20px_rgba(255,255,255,0.65)] scale-[0.98]'
                  : isWrong
                  ? 'bg-red-500/35 border border-red-400/70'
                  : 'ios-glass-subtle hover:border-white/30'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};
