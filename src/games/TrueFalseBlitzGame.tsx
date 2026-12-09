import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, type PanInfo } from 'motion/react';
import { Check, X } from 'lucide-react';
import { WORDS } from '../data/words';
import { speakEnglish } from '../lib/audio';
import { selectSpacedRepetitionWords } from '../lib/logic';
import { useLingoStore } from '../store/useLingoStore';
import type { GameComponentProps } from './types';

interface BlitzCard {
  id: string;
  wordId: string;
  en: string;
  shownUz: string;
  actualUz: string;
  isTrue: boolean;
}

const TOTAL_SECONDS = 60;

export const TrueFalseBlitzGame: React.FC<GameComponentProps> = ({ session }) => {
  const wordProgress = useLingoStore((s) => s.wordProgress);

  const deck = useMemo<BlitzCard[]>(() => {
    const selected = selectSpacedRepetitionWords(WORDS, wordProgress, session.difficulty, 30);
    return selected.map((w, i) => {
      const makeTrue = Math.random() >= 0.45;
      let shownUz = w.uz;
      if (!makeTrue) {
        const fake = WORDS.filter((x) => x.id !== w.id)[
          Math.floor(Math.random() * (WORDS.length - 1))
        ];
        shownUz = fake ? fake.uz : w.uz;
      }
      return {
        id: `${w.id}-${i}`,
        wordId: w.id,
        en: w.en,
        shownUz,
        actualUz: w.uz,
        isTrue: shownUz === w.uz,
      };
    });
  }, [session.difficulty]); // eslint-disable-line react-hooks/exhaustive-deps

  const [idx, setIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [locked, setLocked] = useState(false);

  const current = deck[idx];

  const { setProgress, isPaused, completeGame } = session;

  useEffect(() => {
    setProgress(TOTAL_SECONDS - timeLeft, TOTAL_SECONDS);
  }, [setProgress, timeLeft]);

  useEffect(() => {
    if (isPaused || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [isPaused, timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && !isPaused) {
      completeGame();
    }
  }, [completeGame, isPaused, timeLeft]);

  const handleAnswer = useCallback(
    (userSaysTrue: boolean) => {
      if (locked || session.isPaused || !current) return;
      setLocked(true);

      if (userSaysTrue === current.isTrue) {
        session.registerCorrect(55, current.wordId);
      } else {
        session.registerWrong(
          {
            prompt: `'${current.en}' = '${current.shownUz}'`,
            userAnswer: userSaysTrue ? "To'g'ri" : "Noto'g'ri",
            correctAnswer: `'${current.en}' = '${current.actualUz}'`,
            audioText: current.en,
          },
          current.wordId,
          true
        );
      }

      setTimeout(() => {
        if (idx + 1 >= deck.length) {
          session.completeGame();
        } else {
          setIdx((i) => i + 1);
          setLocked(false);
        }
      }, 220);
    },
    [current, deck.length, idx, locked, session]
  );

  // Keyboard ArrowLeft / ArrowRight
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handleAnswer(false);
      else if (e.key === 'ArrowRight') handleAnswer(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAnswer]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x > 75) handleAnswer(true);
    else if (info.offset.x < -75) handleAnswer(false);
  };

  if (!current) return null;

  return (
    <div className="flex-1 flex flex-col justify-between space-y-5">
      <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
        <span>Chapga — Noto‘g‘ri · O‘ngga — To‘g‘ri</span>
        <span
          className={`font-mono-nums font-extrabold text-sm ${
            timeLeft <= 10 ? 'text-rose-400' : 'text-[#C8F53A]'
          }`}
        >
          {timeLeft}s
        </span>
      </div>

      {/* Swipeable Card */}
      <div className="flex-1 flex items-center justify-center py-2">
        <motion.div
          key={current.id}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.65}
          onDragEnd={handleDragEnd}
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileDrag={{ rotate: 4 }}
          onClick={() => speakEnglish(current.en)}
          className="w-full card-surface p-7 text-center space-y-4 cursor-grab active:cursor-grabbing border border-white/10 shadow-2xl select-none"
        >
          <span className="text-xs font-semibold text-[#9CA3AF]">
            Bu tarjima to‘g‘rimi?
          </span>
          <div className="text-3xl font-extrabold text-white tracking-tight">
            {current.en}
          </div>
          <div className="text-lg font-bold text-[#9CA3AF]">=</div>
          <div className="text-2xl font-extrabold text-[#C8F53A]">
            {current.shownUz}
          </div>
          <p className="text-[11px] text-[#9CA3AF]/70">
            Kartani suring yoki pastdagi tugmani bosing
          </p>
        </motion.div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => handleAnswer(false)}
          disabled={locked}
          className="min-h-[56px] rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 font-extrabold text-sm flex items-center justify-center gap-2 active:scale-[0.95] transition cursor-pointer"
        >
          <X className="w-5 h-5" strokeWidth={2.5} />
          <span>Noto‘g‘ri</span>
        </button>
        <button
          type="button"
          onClick={() => handleAnswer(true)}
          disabled={locked}
          className="min-h-[56px] rounded-2xl bg-[#C8F53A] text-[#14151C] font-extrabold text-sm flex items-center justify-center gap-2 active:scale-[0.95] transition cursor-pointer"
        >
          <Check className="w-5 h-5" strokeWidth={2.8} />
          <span>To‘g‘ri</span>
        </button>
      </div>
    </div>
  );
};
