import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { MemoryGameComponentProps } from '../memoryGameTypes';

function randomDigits(len: number): string {
  let out = '';
  for (let i = 0; i < len; i++) {
    out += String(Math.floor(Math.random() * 10));
  }
  return out;
}

const TOTAL_ROUNDS = 6;

export const NumberMemoryGame: React.FC<MemoryGameComponentProps> = ({ session }) => {
  const initialLen =
    session.difficulty === 'easy' ? 3 : session.difficulty === 'hard' ? 5 : 4;
  const [round, setRound] = useState(1);
  const [reverseMode, setReverseMode] = useState(session.difficulty === 'hard');
  const [digits, setDigits] = useState(() => randomDigits(initialLen));
  const [mode, setMode] = useState<'show' | 'input' | 'feedback'>('show');
  const [answer, setAnswer] = useState('');
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const timerRef = useRef<number | null>(null);

  const expectedAnswer = reverseMode ? digits.split('').reverse().join('') : digits;

  const startRound = useCallback(
    (nextRound: number) => {
      const nextLen = initialLen + (nextRound - 1);
      const nextDigits = randomDigits(nextLen);
      setDigits(nextDigits);
      setAnswer('');
      setLastCorrect(null);
      setMode('show');
      session.setStage(nextRound);
      session.setProgress(nextRound - 1, TOTAL_ROUNDS);
    },
    [initialLen, session]
  );

  useEffect(() => {
    if (mode !== 'show' || session.isPaused) return;
    const durationMs = Math.max(1200, 900 + digits.length * 360);
    timerRef.current = window.setTimeout(() => {
      setMode('input');
    }, durationMs);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [digits, mode, session.isPaused]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (mode !== 'input' || !answer.trim() || session.isPaused) return;
    const clean = answer.trim();
    const ok = clean === expectedAnswer;
    setLastCorrect(ok);
    setMode('feedback');

    if (ok) {
      session.registerCorrect(120 + digits.length * 25);
    } else {
      session.registerWrong(
        {
          prompt: `${reverseMode ? 'Teskari tartib' : 'Raqamlar'}: ${digits}`,
          userAnswer: clean,
          correctAnswer: expectedAnswer,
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
    }, 950);
  };

  return (
    <div className="ios-glass-card rounded-3xl p-6 space-y-5 text-center">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-white/70 font-mono-nums">
          Bosqich {round}/{TOTAL_ROUNDS} · {digits.length} ta raqam
        </span>
        <button
          type="button"
          onClick={() => setReverseMode((v) => !v)}
          disabled={mode !== 'show' || round > 1}
          aria-pressed={reverseMode}
          className={`min-h-[36px] px-3 rounded-full text-[11px] font-bold transition cursor-pointer disabled:opacity-50 ${
            reverseMode
              ? 'bg-white text-black'
              : 'ios-glass-subtle text-white/80 hover:text-white'
          }`}
        >
          {reverseMode ? 'Teskari tartib: Yoqilgan' : "Teskari tartibga o'tish"}
        </button>
      </div>

      {mode === 'show' && (
        <div className="py-10 space-y-3">
          <p className="text-xs text-white/65">
            {reverseMode
              ? 'Raqamlarni eslab qoling va TESKARI tartibda kiriting'
              : 'Raqamlarni diqqat bilan eslab qoling'}
          </p>
          <div className="text-4xl sm:text-5xl font-extrabold font-mono-nums tracking-[0.22em] text-white py-3">
            {digits}
          </div>
          <div className="h-1.5 w-36 mx-auto rounded-full bg-white/15 overflow-hidden">
            <div className="h-full bg-white animate-pulse w-full" />
          </div>
        </div>
      )}

      {mode === 'input' && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <label htmlFor="num-mem-input" className="block text-xs text-white/75 font-semibold">
            {reverseMode
              ? 'Eslab qolgan raqamlarni teskari tartibda yozing'
              : 'Eslab qolgan raqamlarni kiriting'}
          </label>
          <input
            id="num-mem-input"
            type="text"
            inputMode="numeric"
            autoFocus
            value={answer}
            onChange={(e) => setAnswer(e.target.value.replace(/\D/g, ''))}
            placeholder="Masalan: 4829"
            className="w-full min-h-[54px] px-4 rounded-2xl bg-white/10 border border-white/25 text-center text-2xl font-extrabold font-mono-nums tracking-[0.2em] text-white focus:outline-none focus:border-white"
          />

          <div className="grid grid-cols-5 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setAnswer((prev) => `${prev}${d}`)}
                className="min-h-[44px] rounded-xl ios-glass-subtle text-base font-bold font-mono-nums text-white hover:bg-white/15 active:scale-[0.95] cursor-pointer"
              >
                {d}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAnswer((p) => p.slice(0, -1))}
              className="min-h-[46px] px-4 rounded-2xl ios-glass-subtle text-xs font-bold text-white/80 cursor-pointer"
            >
              O‘chirish
            </button>
            <button
              type="submit"
              disabled={!answer}
              className="flex-1 min-h-[46px] rounded-full bg-white text-black font-extrabold text-sm disabled:opacity-40 cursor-pointer"
            >
              Tekshirish
            </button>
          </div>
        </form>
      )}

      {mode === 'feedback' && (
        <div className="py-8 space-y-2">
          <div className="text-2xl font-extrabold text-white">
            {lastCorrect ? "To'g'ri! ✓" : "Noto'g'ri ✕"}
          </div>
          <p className="text-xs text-white/70 font-mono-nums">
            To‘g‘ri javob: <strong className="text-white">{expectedAnswer}</strong>
          </p>
        </div>
      )}
    </div>
  );
};
