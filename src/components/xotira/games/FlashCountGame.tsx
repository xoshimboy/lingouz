import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Emoji } from '../../Emoji';
import type { MemoryGameComponentProps } from '../memoryGameTypes';

const FLASH_SYMBOLS = ['🍎', '⭐', '🚗', '🐶', '⚽', '🌙', '🔔', '🏆'];
const TOTAL_ROUNDS = 6;

interface FlashRound {
  items: string[];
  mode: 'count' | 'which';
  question: string;
  options: string[];
  correctOption: string;
}

function makeFlashRound(round: number, difficulty: 'easy' | 'medium' | 'hard'): FlashRound {
  const minN = difficulty === 'easy' ? 3 : difficulty === 'hard' ? 6 : 4;
  const count = Math.min(9, minN + Math.floor(Math.random() * 4) + Math.floor(round / 3));
  const shuffledPool = [...FLASH_SYMBOLS].sort(() => Math.random() - 0.5);
  const presentSubset = shuffledPool.slice(0, Math.min(4, count));
  const items = Array.from(
    { length: count },
    () => presentSubset[Math.floor(Math.random() * presentSubset.length)]
  );

  if (round % 2 === 1) {
    const nums = new Set<number>([count]);
    while (nums.size < 4) {
      const candidate = Math.max(2, count + Math.floor(Math.random() * 5) - 2);
      nums.add(candidate);
    }
    const options = Array.from(nums)
      .sort((a, b) => a - b)
      .map(String);
    return {
      items,
      mode: 'count',
      question: 'Ekranda jami nechta belgi ko‘rindi?',
      options,
      correctOption: String(count),
    };
  }

  const target = items[0];
  const absent = shuffledPool.filter((s) => !items.includes(s)).slice(0, 3);
  const options = [target, ...absent].sort(() => Math.random() - 0.5);
  return {
    items,
    mode: 'which',
    question: 'Quyidagi belgilardan qaysi biri ekranda bor edi?',
    options,
    correctOption: target,
  };
}

export const FlashCountGame: React.FC<MemoryGameComponentProps> = ({ session }) => {
  const [round, setRound] = useState(1);
  const [data, setData] = useState<FlashRound>(() => makeFlashRound(1, session.difficulty));
  const [phase, setPhase] = useState<'flash' | 'ask'>('flash');
  const timerRef = useRef<number | null>(null);

  const nextRound = useCallback(
    (r: number) => {
      setData(makeFlashRound(r, session.difficulty));
      setPhase('flash');
      session.setStage(r);
      session.setProgress(r - 1, TOTAL_ROUNDS);
    },
    [session]
  );

  useEffect(() => {
    if (phase !== 'flash' || session.isPaused) return;
    const ms = session.difficulty === 'hard' ? 1100 : session.difficulty === 'easy' ? 1850 : 1450;
    timerRef.current = window.setTimeout(() => setPhase('ask'), ms);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [phase, session.difficulty, session.isPaused]);

  const handleAnswer = (opt: string) => {
    if (phase !== 'ask' || session.isPaused) return;
    if (opt === data.correctOption) {
      session.registerCorrect(115 + round * 15);
    } else {
      session.registerWrong(
        {
          prompt: data.question,
          userAnswer: opt,
          correctAnswer: data.correctOption,
        },
        true
      );
    }
    if (round >= TOTAL_ROUNDS) {
      session.completeGame({ stageReached: round });
    } else {
      const nr = round + 1;
      setRound(nr);
      nextRound(nr);
    }
  };

  return (
    <div className="ios-glass-card rounded-3xl p-6 space-y-5 text-center">
      <div className="flex items-center justify-between text-xs text-white/75">
        <span>Bosqich {round}/{TOTAL_ROUNDS}</span>
        <span className="font-bold text-white">
          {phase === 'flash' ? 'Tezda ko‘zdan kechiring!' : 'Javobni tanlang'}
        </span>
      </div>

      {phase === 'flash' ? (
        <div className="min-h-[190px] rounded-3xl ios-glass-subtle p-4 flex flex-wrap items-center justify-center gap-4">
          {data.items.map((sym, idx) => (
            <span key={idx} className="text-4xl">
              <Emoji symbol={sym} fontOnly />
            </span>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <h3 className="text-base font-extrabold text-white">{data.question}</h3>
          <div className="grid grid-cols-2 gap-3">
            {data.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(opt)}
                className="min-h-[60px] rounded-2xl ios-glass-subtle hover:border-white/40 text-2xl font-extrabold font-mono-nums text-white flex items-center justify-center cursor-pointer active:scale-[0.97] transition"
              >
                {data.mode === 'which' ? <Emoji symbol={opt} fontOnly /> : opt}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
