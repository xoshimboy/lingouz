import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Delete, RotateCcw, Volume2 } from 'lucide-react';
import { WORDS } from '../data/words';
import { speakEnglish } from '../lib/audio';
import {
  evaluateWordleGuess,
  getDailyWordleWord,
  getTodayDateString,
  selectSpacedRepetitionWords,
  type WordleTileState,
} from '../lib/logic';
import { useLingoStore } from '../store/useLingoStore';
import type { GameComponentProps } from './types';

type SubMode = 'scramble' | 'wordle';

const SCRAMBLE_ROUNDS = 8;
const WORDLE_ROWS = 6;
const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL'],
];

interface ScrambleLetter {
  id: string;
  char: string;
}

export const WordScrambleGame: React.FC<GameComponentProps> = ({ session }) => {
  const wordProgress = useLingoStore((s) => s.wordProgress);
  const [mode, setMode] = useState<SubMode>('scramble');

  // --- SCRAMBLE STATE ---
  const scrambleWords = useMemo(() => {
    const clean = WORDS.filter((w) => /^[a-zA-Z]{4,9}$/.test(w.en));
    return selectSpacedRepetitionWords(clean, wordProgress, session.difficulty, SCRAMBLE_ROUNDS);
  }, [session.difficulty]); // eslint-disable-line react-hooks/exhaustive-deps

  const [scIdx, setScIdx] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [scResult, setScResult] = useState<'idle' | 'right' | 'wrong'>('idle');

  const currentScWord = scrambleWords[scIdx];

  const shuffledLetters = useMemo<ScrambleLetter[]>(() => {
    if (!currentScWord) return [];
    const chars = currentScWord.en
      .toUpperCase()
      .split('')
      .map((char, i) => ({ id: `${currentScWord.id}-${i}`, char }));
    for (let i = chars.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars;
  }, [currentScWord]);

  // --- WORDLE STATE ---
  const dailyWordle = useMemo(
    () => getDailyWordleWord(WORDS, getTodayDateString()),
    []
  );
  const targetWordle = dailyWordle.en.toUpperCase();
  const [guesses, setGuesses] = useState<Array<{ word: string; evals: WordleTileState[] }>>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [wordleDone, setWordleDone] = useState<'playing' | 'won' | 'lost'>('playing');

  const { setProgress } = session;

  useEffect(() => {
    if (mode === 'scramble') {
      setProgress(scIdx, SCRAMBLE_ROUNDS);
    } else {
      setProgress(guesses.length, WORDLE_ROWS);
    }
  }, [guesses.length, mode, scIdx, setProgress]);

  // --- SCRAMBLE HANDLERS ---
  const builtWord = selectedIds
    .map((id) => shuffledLetters.find((l) => l.id === id)?.char || '')
    .join('');

  const handleCheckScramble = () => {
    if (!currentScWord || scResult !== 'idle' || builtWord.length === 0) return;
    const isRight = builtWord.toUpperCase() === currentScWord.en.toUpperCase();
    setScResult(isRight ? 'right' : 'wrong');
    speakEnglish(currentScWord.en);

    if (isRight) {
      session.registerCorrect(90, currentScWord.id);
    } else {
      session.registerWrong(
        {
          prompt: currentScWord.uz,
          userAnswer: builtWord,
          correctAnswer: currentScWord.en,
          audioText: currentScWord.en,
        },
        currentScWord.id,
        true
      );
    }

    setTimeout(() => {
      if (scIdx + 1 >= SCRAMBLE_ROUNDS) {
        session.completeGame();
      } else {
        setScIdx((i) => i + 1);
        setSelectedIds([]);
        setScResult('idle');
      }
    }, 750);
  };

  // --- WORDLE HANDLERS ---
  const submitWordleGuess = useCallback(() => {
    if (wordleDone !== 'playing' || currentGuess.length !== 5) return;
    const evals = evaluateWordleGuess(currentGuess, targetWordle);
    const nextGuesses = [...guesses, { word: currentGuess, evals }];
    setGuesses(nextGuesses);
    setCurrentGuess('');

    if (currentGuess === targetWordle) {
      setWordleDone('won');
      speakEnglish(dailyWordle.en);
      const bonus = (WORDLE_ROWS - nextGuesses.length + 1) * 45;
      session.registerCorrect(180 + bonus, dailyWordle.id);
      setTimeout(
        () => session.completeGame({ customCorrectCount: 1, customTotalCount: 1 }),
        900
      );
    } else if (nextGuesses.length >= WORDLE_ROWS) {
      setWordleDone('lost');
      session.registerWrong(
        {
          prompt: `Kunlik Wordle (${dailyWordle.uz})`,
          userAnswer: currentGuess,
          correctAnswer: targetWordle,
          audioText: dailyWordle.en,
        },
        dailyWordle.id,
        false
      );
      setTimeout(
        () => session.completeGame({ customCorrectCount: 0, customTotalCount: 1 }),
        950
      );
    }
  }, [currentGuess, dailyWordle.en, dailyWordle.id, dailyWordle.uz, guesses, session, targetWordle, wordleDone]);

  const handleWordleKey = useCallback(
    (key: string) => {
      if (mode !== 'wordle' || wordleDone !== 'playing' || session.isPaused) return;
      if (key === 'ENTER') {
        submitWordleGuess();
      } else if (key === 'DEL' || key === 'BACKSPACE') {
        setCurrentGuess((g) => g.slice(0, -1));
      } else if (/^[A-Z]$/.test(key) && currentGuess.length < 5) {
        setCurrentGuess((g) => g + key);
      }
    },
    [currentGuess.length, mode, session.isPaused, submitWordleGuess, wordleDone]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (mode !== 'wordle' || session.isPaused) return;
      const k = e.key.toUpperCase();
      if (k === 'ENTER') handleWordleKey('ENTER');
      else if (k === 'BACKSPACE') handleWordleKey('DEL');
      else if (/^[A-Z]$/.test(k)) handleWordleKey(k);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleWordleKey, mode, session.isPaused]);

  const keyStatuses = useMemo(() => {
    const map: Record<string, WordleTileState> = {};
    const rank: Record<WordleTileState, number> = { absent: 1, present: 2, correct: 3 };
    guesses.forEach((g) => {
      g.word.split('').forEach((ch, idx) => {
        const st = g.evals[idx];
        if (!map[ch] || rank[st] > rank[map[ch]]) {
          map[ch] = st;
        }
      });
    });
    return map;
  }, [guesses]);

  return (
    <div className="flex-1 flex flex-col justify-between space-y-4">
      {/* Mode Switcher */}
      <div className="flex items-center gap-1 p-1 rounded-full bg-[#1E2029] border border-white/[0.06]">
        <button
          type="button"
          onClick={() => setMode('scramble')}
          className={`flex-1 min-h-[40px] rounded-full text-xs font-bold transition cursor-pointer ${
            mode === 'scramble'
              ? 'bg-[#C8F53A] text-[#14151C]'
              : 'text-[#9CA3AF] hover:text-white'
          }`}
        >
          Harf terish
        </button>
        <button
          type="button"
          onClick={() => setMode('wordle')}
          className={`flex-1 min-h-[40px] rounded-full text-xs font-bold transition cursor-pointer ${
            mode === 'wordle'
              ? 'bg-[#C8F53A] text-[#14151C]'
              : 'text-[#9CA3AF] hover:text-white'
          }`}
        >
          Kunlik Wordle (5 harf)
        </button>
      </div>

      {mode === 'scramble' && currentScWord && (
        <div className="flex-1 flex flex-col justify-between space-y-4">
          <div className="card-surface p-5 text-center space-y-2">
            <span className="text-xs text-[#9CA3AF]">
              So‘z {scIdx + 1}/{SCRAMBLE_ROUNDS} · {currentScWord.category}
            </span>
            <h3 className="text-2xl font-extrabold text-white">{currentScWord.uz}</h3>
            <p className="text-xs text-[#9CA3AF]">
              Harflarni to‘g‘ri tartibda joylashtiring
            </p>
          </div>

          {/* Answer Slots */}
          <div className="flex flex-wrap items-center justify-center gap-2 min-h-[60px]">
            {Array.from({ length: currentScWord.en.length }).map((_, idx) => {
              const letterId = selectedIds[idx];
              const letter = shuffledLetters.find((l) => l.id === letterId);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!letter || scResult !== 'idle'}
                  onClick={() => {
                    if (letter) {
                      setSelectedIds((prev) => prev.filter((id) => id !== letter.id));
                    }
                  }}
                  className={`w-11 h-12 rounded-2xl font-extrabold text-lg font-mono-nums flex items-center justify-center border transition ${
                    scResult === 'right'
                      ? 'bg-[#C8F53A]/20 border-[#C8F53A] text-[#C8F53A]'
                      : scResult === 'wrong'
                      ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                      : letter
                      ? 'bg-[#2A2B35] border-[#C8F53A]/60 text-white cursor-pointer'
                      : 'bg-[#1E2029] border-white/[0.08] text-transparent'
                  }`}
                >
                  {letter?.char || '_'}
                </button>
              );
            })}
          </div>

          {/* Shuffled Letter Pool */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {shuffledLetters.map((item) => {
              const used = selectedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={used || scResult !== 'idle'}
                  onClick={() => setSelectedIds((prev) => [...prev, item.id])}
                  className={`min-w-[46px] h-12 px-3 rounded-2xl font-extrabold text-lg font-mono-nums border transition active:scale-[0.94] cursor-pointer ${
                    used
                      ? 'opacity-20 bg-[#14151C] border-white/5 text-[#9CA3AF]'
                      : 'bg-[#1E2029] border-white/15 text-white hover:border-[#C8F53A]'
                  }`}
                >
                  {item.char}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              disabled={selectedIds.length === 0 || scResult !== 'idle'}
              aria-label="Tozalash"
              className="w-12 h-12 rounded-2xl bg-[#1E2029] border border-white/[0.08] flex items-center justify-center text-white/80 disabled:opacity-35 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds((prev) => prev.slice(0, -1))}
              disabled={selectedIds.length === 0 || scResult !== 'idle'}
              aria-label="Oxirgi harfni o'chirish"
              className="w-12 h-12 rounded-2xl bg-[#1E2029] border border-white/[0.08] flex items-center justify-center text-white/80 disabled:opacity-35 cursor-pointer"
            >
              <Delete className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleCheckScramble}
              disabled={builtWord.length !== currentScWord.en.length || scResult !== 'idle'}
              className="flex-1 min-h-[48px] rounded-full bg-[#C8F53A] text-[#14151C] font-extrabold text-sm disabled:opacity-40 active:scale-[0.97] transition cursor-pointer"
            >
              Tekshirish
            </button>
          </div>
        </div>
      )}

      {mode === 'wordle' && (
        <div className="flex-1 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between px-1 text-xs text-[#9CA3AF]">
            <span>Kunlik 5 harfli so‘z · Maslahat: {dailyWordle.category}</span>
            <button
              type="button"
              onClick={() => speakEnglish(dailyWordle.en)}
              aria-label="Talaffuz ishorasini tinglash"
              className="inline-flex items-center gap-1 text-[#C8F53A] font-semibold cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Ishora</span>
            </button>
          </div>

          {/* 6x5 Wordle Grid */}
          <div className="grid grid-rows-6 gap-1.5 max-w-[290px] w-full mx-auto">
            {Array.from({ length: WORDLE_ROWS }).map((_, rIdx) => {
              const submitted = guesses[rIdx];
              const isCurrent = rIdx === guesses.length && wordleDone === 'playing';
              const rowChars = submitted
                ? submitted.word.split('')
                : isCurrent
                ? currentGuess.padEnd(5, ' ').split('')
                : [' ', ' ', ' ', ' ', ' '];

              return (
                <div key={rIdx} className="grid grid-cols-5 gap-1.5">
                  {rowChars.map((ch, cIdx) => {
                    const state = submitted?.evals[cIdx];
                    const tileClass =
                      state === 'correct'
                        ? 'bg-[#C8F53A] border-[#C8F53A] text-[#14151C]'
                        : state === 'present'
                        ? 'bg-[#FB923C] border-[#FB923C] text-[#14151C]'
                        : state === 'absent'
                        ? 'bg-[#2A2B35] border-[#2A2B35] text-white/60'
                        : ch.trim()
                        ? 'bg-[#1E2029] border-white/35 text-white'
                        : 'bg-[#1E2029] border-white/[0.07] text-transparent';

                    return (
                      <div
                        key={cIdx}
                        className={`h-12 rounded-xl border font-extrabold text-xl font-mono-nums flex items-center justify-center transition-colors ${tileClass}`}
                      >
                        {ch.trim()}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {wordleDone === 'lost' && (
            <p className="text-center text-xs font-bold text-[#FB923C]">
              Kunlik so‘z: <span className="text-white">{targetWordle}</span> ({dailyWordle.uz})
            </p>
          )}

          {/* On-screen QWERTY Keyboard */}
          <div className="space-y-1.5">
            {KEYBOARD_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="flex justify-center gap-1">
                {row.map((key) => {
                  const isWide = key === 'ENTER' || key === 'DEL';
                  const st = keyStatuses[key];
                  const keyBg =
                    st === 'correct'
                      ? 'bg-[#C8F53A] text-[#14151C]'
                      : st === 'present'
                      ? 'bg-[#FB923C] text-[#14151C]'
                      : st === 'absent'
                      ? 'bg-[#14151C] text-white/35'
                      : 'bg-[#2A2B35] text-white';

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleWordleKey(key)}
                      className={`min-h-[44px] rounded-xl font-bold text-xs flex items-center justify-center active:scale-[0.94] transition cursor-pointer ${
                        isWide ? 'px-2.5 text-[10px]' : 'flex-1 max-w-[36px]'
                      } ${keyBg}`}
                    >
                      {key === 'ENTER' ? 'OK' : key === 'DEL' ? '⌫' : key}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
