import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { WORDS } from '../data/words';
import { speakEnglish } from '../lib/audio';
import {
  calculateDictationResult,
  selectSpacedRepetitionWords,
} from '../lib/logic';
import { useLingoStore } from '../store/useLingoStore';
import { Emoji } from '../components/Emoji';
import type { GameComponentProps } from './types';

const TOTAL_ROUNDS = 8;

export const ListeningDictationGame: React.FC<GameComponentProps> = ({ session }) => {
  const wordProgress = useLingoStore((s) => s.wordProgress);
  const items = useMemo(() => {
    const cleanWords = WORDS.filter((w) => !w.en.includes(' ') && !w.en.includes('-'));
    return selectSpacedRepetitionWords(cleanWords, wordProgress, session.difficulty, TOTAL_ROUNDS);
  }, [session.difficulty]); // eslint-disable-line react-hooks/exhaustive-deps

  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<ReturnType<typeof calculateDictationResult> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const current = items[index];

  const { setProgress, isPaused } = session;

  useEffect(() => {
    setProgress(index, TOTAL_ROUNDS);
  }, [index, setProgress]);

  useEffect(() => {
    if (current && !isPaused && !feedback) {
      speakEnglish(current.en, 0.92);
      inputRef.current?.focus();
    }
  }, [current, feedback, isPaused]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || feedback || session.isPaused) return;
    if (!input.trim()) return;

    const result = calculateDictationResult(input, current.en);
    setFeedback(result);

    if (result.isExact) {
      session.registerCorrect(95, current.id);
    } else if (result.isPartial) {
      session.registerCorrect(Math.round(55 * (result.accuracy / 100)), current.id);
    } else {
      session.registerWrong(
        {
          prompt: `Tinglangan so‘z (${current.uz})`,
          userAnswer: input.trim(),
          correctAnswer: current.en,
          audioText: current.en,
        },
        current.id,
        true
      );
    }
  };

  const handleNext = () => {
    if (index + 1 >= TOTAL_ROUNDS) {
      session.completeGame();
    } else {
      setIndex((i) => i + 1);
      setInput('');
      setFeedback(null);
    }
  };

  if (!current) return null;

  return (
    <div className="flex-1 flex flex-col justify-between space-y-5">
      <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
        <span>Eshitgan so‘zingizni inglizcha yozing</span>
        <span className="font-mono-nums font-bold text-white">
          {index + 1}/{TOTAL_ROUNDS}
        </span>
      </div>

      <div className="card-surface p-6 text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-3xl bg-[#38BDF8]/15 border border-[#38BDF8]/30 flex items-center justify-center">
          <Emoji symbol="🎧" className="text-3xl" />
        </div>

        <p className="text-xs text-[#9CA3AF]">
          Ma’nosi: <span className="text-white font-bold">{current.uz}</span>
        </p>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => speakEnglish(current.en, 0.92)}
            className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#C8F53A] text-[#14151C] font-bold text-xs flex items-center gap-2 active:scale-[0.96] transition cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>Qayta tinglash</span>
          </button>

          <button
            type="button"
            onClick={() => speakEnglish(current.en, 0.6)}
            className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#2A2B35] text-white font-bold text-xs flex items-center gap-1.5 active:scale-[0.96] transition cursor-pointer"
          >
            <Emoji symbol="🐢" className="text-sm" />
            <span>Sekin</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <label htmlFor="dictation-input" className="sr-only">
          Eshitgan so‘zingizni kiriting
        </label>
        <input
          id="dictation-input"
          ref={inputRef}
          type="text"
          value={input}
          disabled={Boolean(feedback)}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Inglizcha so‘zni yozing..."
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="w-full min-h-[52px] px-4 rounded-2xl bg-[#1E2029] border border-white/10 text-center text-lg font-bold text-white placeholder:text-[#9CA3AF]/50 focus:outline-none focus:border-[#C8F53A]"
        />

        {feedback && (
          <div className="card-surface p-4 space-y-2.5 text-center">
            <div className="text-sm font-bold">
              {feedback.isExact ? (
                <span className="text-[#C8F53A]">To‘g‘ri! 100% aniq ✅</span>
              ) : feedback.isPartial ? (
                <span className="text-[#FB923C]">
                  Deyarli to‘g‘ri! ({feedback.accuracy}% o‘xshashlik)
                </span>
              ) : (
                <span className="text-rose-400">
                  To‘g‘ri javob: <strong className="text-white">{current.en}</strong>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1 font-mono-nums text-base font-bold">
              {feedback.diffs.map((d, i) => (
                <span
                  key={i}
                  className={`px-1.5 py-0.5 rounded-md ${
                    d.status === 'match'
                      ? 'bg-[#C8F53A]/20 text-[#C8F53A]'
                      : d.status === 'wrong'
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {d.char}
                </span>
              ))}
            </div>
          </div>
        )}

        {!feedback ? (
          <button
            type="submit"
            disabled={!input.trim()}
            className="w-full min-h-[48px] rounded-full bg-[#C8F53A] text-[#14151C] font-extrabold text-sm disabled:opacity-40 active:scale-[0.97] transition cursor-pointer"
          >
            Tekshirish
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            className="w-full min-h-[48px] rounded-full bg-[#C8F53A] text-[#14151C] font-extrabold text-sm active:scale-[0.97] transition cursor-pointer"
          >
            {index + 1 >= TOTAL_ROUNDS ? 'Natijani ko‘rish' : 'Keyingi so‘z'}
          </button>
        )}
      </form>
    </div>
  );
};
