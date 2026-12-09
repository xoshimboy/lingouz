import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, Wand2, SkipForward } from 'lucide-react';
import { WORDS } from '../data/words';
import { speakEnglish } from '../lib/audio';
import { getDifficultyConfig, selectSpacedRepetitionWords } from '../lib/logic';
import { useLingoStore } from '../store/useLingoStore';
import type { WordItem } from '../types';
import type { GameComponentProps } from './types';

interface QuizQuestion {
  word: WordItem;
  direction: 'en-uz' | 'uz-en';
  prompt: string;
  correctOption: string;
  options: string[];
}

const TOTAL_QUESTIONS = 15;

export const SpeedQuizGame: React.FC<GameComponentProps> = ({ session }) => {
  const wordProgress = useLingoStore((s) => s.wordProgress);
  const coins = useLingoStore((s) => s.user.coins);
  const spendCoins = useLingoStore((s) => s.spendCoins);

  const config = getDifficultyConfig(session.difficulty);
  const timePerQuestion = config.quizSeconds;

  const questions = useMemo<QuizQuestion[]>(() => {
    const selected = selectSpacedRepetitionWords(WORDS, wordProgress, session.difficulty, TOTAL_QUESTIONS);
    return selected.map((w, idx) => {
      const direction: 'en-uz' | 'uz-en' = idx % 2 === 0 ? 'en-uz' : 'uz-en';
      const distractors = WORDS.filter((d) => d.id !== w.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      const correctOption = direction === 'en-uz' ? w.uz : w.en;
      const options = [
        correctOption,
        ...distractors.map((d) => (direction === 'en-uz' ? d.uz : d.en)),
      ].sort(() => Math.random() - 0.5);

      return {
        word: w,
        direction,
        prompt: direction === 'en-uz' ? w.en : w.uz,
        correctOption,
        options,
      };
    });
  }, [session.difficulty]); // eslint-disable-line react-hooks/exhaustive-deps

  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(timePerQuestion);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [hiddenOptions, setHiddenOptions] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const advanceTimerRef = useRef<number | null>(null);

  const current = questions[index];

  const { setProgress, isPaused, registerWrong, completeGame } = session;

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setProgress(index, TOTAL_QUESTIONS);
  }, [index, setProgress]);

  const advance = useCallback(() => {
    advanceTimerRef.current = null;
    if (index + 1 >= TOTAL_QUESTIONS) {
      completeGame();
    } else {
      setIndex((i) => i + 1);
      setTimeLeft(timePerQuestion);
      setSelectedOption(null);
      setHiddenOptions([]);
      setLocked(false);
    }
  }, [completeGame, index, timePerQuestion]);

  // Per-question shrinking countdown timer
  useEffect(() => {
    if (isPaused || locked || !current || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [current, isPaused, locked, timeLeft]);

  useEffect(() => {
    if (timeLeft !== 0 || locked || isPaused || !current) return;
    setLocked(true);
    registerWrong(
      {
        prompt: current.prompt,
        userAnswer: 'Vaqt tugadi',
        correctAnswer: current.correctOption,
        audioText: current.word.en,
      },
      current.word.id,
      true
    );
    advanceTimerRef.current = window.setTimeout(advance, 700);
  }, [advance, current, isPaused, locked, registerWrong, timeLeft]);

  const handleChoose = useCallback(
    (opt: string) => {
      if (locked || session.isPaused || !current || hiddenOptions.includes(opt)) return;
      setLocked(true);
      setSelectedOption(opt);

      if (opt === current.correctOption) {
        const speedBonus = timeLeft * 6;
        session.registerCorrect(65 + speedBonus, current.word.id);
      } else {
        session.registerWrong(
          {
            prompt: current.prompt,
            userAnswer: opt,
            correctAnswer: current.correctOption,
            audioText: current.word.en,
          },
          current.word.id,
          true
        );
      }

      setTimeout(advance, 580);
    },
    [advance, current, hiddenOptions, locked, session, timeLeft]
  );

  // Number keys 1-4 keyboard support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (locked || session.isPaused || !current) return;
      const num = Number(e.key);
      if (num >= 1 && num <= 4) {
        const opt = current.options[num - 1];
        if (opt && !hiddenOptions.includes(opt)) {
          handleChoose(opt);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, handleChoose, hiddenOptions, locked, session.isPaused]);

  const handleFiftyFifty = () => {
    if (locked || hiddenOptions.length > 0 || !current) return;
    if (!spendCoins(15)) return;
    const wrongOpts = current.options.filter((o) => o !== current.correctOption);
    setHiddenOptions(wrongOpts.slice(0, 2));
  };

  const handleSkip = () => {
    if (locked || !current) return;
    if (!spendCoins(10)) return;
    setLocked(true);
    setTimeout(advance, 250);
  };

  if (!current) return null;
  const barPct = Math.round((timeLeft / timePerQuestion) * 100);

  return (
    <div className="flex-1 flex flex-col justify-between space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
          <span>
            Savol <span className="text-white font-bold font-mono-nums">{index + 1}/{TOTAL_QUESTIONS}</span>
          </span>
          <span className="font-mono-nums font-bold text-[#C8F53A]">{timeLeft}s</span>
        </div>
        <div className="h-2 w-full rounded-full bg-white/[0.07] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              timeLeft <= 3 ? 'bg-rose-500' : 'bg-[#38BDF8]'
            }`}
            style={{ width: `${barPct}%` }}
          />
        </div>
      </div>

      <div className="card-surface p-6 text-center space-y-3">
        <div className="text-xs font-semibold text-[#9CA3AF]">
          {current.direction === 'en-uz'
            ? "O'zbekcha tarjimasini toping"
            : 'Inglizcha tarjimasini toping'}
        </div>
        <div className="text-3xl font-extrabold text-white tracking-tight break-words">
          {current.prompt}
        </div>
        {current.direction === 'en-uz' && (
          <button
            type="button"
            onClick={() => speakEnglish(current.word.en)}
            aria-label="So'zni tinglash"
            className="mx-auto inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full bg-[#2A2B35] text-xs font-semibold text-white/85 hover:text-[#C8F53A] cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>Tinglash</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {current.options.map((opt, idx) => {
          const isHidden = hiddenOptions.includes(opt);
          const isPicked = selectedOption === opt;
          const isRight = opt === current.correctOption;

          let btnStyle = 'bg-[#1E2029] border-white/[0.08] text-white hover:border-white/25';
          if (locked) {
            if (isRight) btnStyle = 'bg-[#C8F53A]/20 border-[#C8F53A] text-[#C8F53A]';
            else if (isPicked) btnStyle = 'bg-rose-500/20 border-rose-500 text-rose-300';
          }

          return (
            <button
              key={opt}
              type="button"
              disabled={locked || isHidden}
              onClick={() => handleChoose(opt)}
              className={`min-h-[54px] px-4 py-3 rounded-2xl border text-left font-bold text-sm flex items-center justify-between gap-3 transition active:scale-[0.97] cursor-pointer ${
                isHidden ? 'opacity-20 pointer-events-none' : ''
              } ${btnStyle}`}
            >
              <span className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-xl bg-white/[0.06] text-xs font-mono-nums flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span>{opt}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Lifelines */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={handleFiftyFifty}
          disabled={locked || hiddenOptions.length > 0 || coins < 15}
          className="flex-1 min-h-[44px] rounded-2xl bg-[#1E2029] border border-white/[0.07] text-xs font-bold text-white disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Wand2 className="w-4 h-4 text-[#8B5CF6]" />
          <span>50/50 (15 💎)</span>
        </button>
        <button
          type="button"
          onClick={handleSkip}
          disabled={locked || coins < 10}
          className="flex-1 min-h-[44px] rounded-2xl bg-[#1E2029] border border-white/[0.07] text-xs font-bold text-white disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <SkipForward className="w-4 h-4 text-[#38BDF8]" />
          <span>O‘tkazish (10 💎)</span>
        </button>
      </div>
    </div>
  );
};
