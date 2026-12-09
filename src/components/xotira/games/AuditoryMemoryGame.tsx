import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import type { MemoryGameComponentProps } from '../memoryGameTypes';

const AUDITORY_WORDS = [
  'apple', 'water', 'river', 'music', 'clock', 'train',
  'smile', 'cloud', 'earth', 'light', 'garden', 'bridge',
];

export function isBrowserTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

const TOTAL_ROUNDS = 4;

export const AuditoryMemoryGame: React.FC<MemoryGameComponentProps> = ({ session }) => {
  const ttsSupported = isBrowserTtsSupported();
  const baseLen = session.difficulty === 'easy' ? 3 : session.difficulty === 'hard' ? 5 : 4;
  const [round, setRound] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const mountedRef = useRef(true);

  const sequenceLen = Math.min(6, baseLen + Math.floor((round - 1) / 2));

  const { sequence, options } = useMemo(() => {
    const shuffled = [...AUDITORY_WORDS].sort(() => Math.random() - 0.5);
    const seq = shuffled.slice(0, sequenceLen);
    const opts = [...seq, ...shuffled.slice(sequenceLen, sequenceLen + 2)].sort(
      () => Math.random() - 0.5
    );
    return { sequence: seq, options: opts };
  }, [round, sequenceLen]);

  const speakSequence = useCallback(async () => {
    if (!ttsSupported || speaking) return;
    setSpeaking(true);
    try {
      window.speechSynthesis.cancel();
      for (const word of sequence) {
        if (!mountedRef.current) break;
        await new Promise<void>((resolve) => {
          const u = new SpeechSynthesisUtterance(word);
          u.lang = 'en-US';
          u.rate = 0.9;
          u.onend = () => resolve();
          u.onerror = () => resolve();
          window.speechSynthesis.speak(u);
          window.setTimeout(resolve, 1400);
        });
      }
    } finally {
      if (mountedRef.current) setSpeaking(false);
    }
  }, [sequence, speaking, ttsSupported]);

  useEffect(() => {
    mountedRef.current = true;
    session.setStage(round);
    session.setProgress(round - 1, TOTAL_ROUNDS);
    if (ttsSupported && !session.isPaused) {
      void speakSequence();
    }
    return () => {
      mountedRef.current = false;
      if (ttsSupported) window.speechSynthesis.cancel();
    };
  }, [round, session.isPaused, ttsSupported]);

  if (!ttsSupported) {
    return (
      <div className="ios-glass-card rounded-3xl p-6 text-center space-y-3">
        <p className="text-sm font-bold text-white">
          Ovozli o‘qish (TTS) ushbu brauzerda mavjud emas
        </p>
        <p className="text-xs text-white/65">
          Eshitish xotirasi o‘yini brauzerning SpeechSynthesis xizmatidan foydalanadi.
        </p>
      </div>
    );
  }

  const handleSelectWord = (word: string) => {
    if (speaking || session.isPaused || picked.includes(word)) return;
    const expected = sequence[picked.length];
    if (word === expected) {
      const next = [...picked, word];
      setPicked(next);
      if (next.length === sequence.length) {
        session.registerCorrect(135 + sequence.length * 20);
        if (round >= TOTAL_ROUNDS) {
          session.completeGame({ stageReached: round });
        } else {
          setPicked([]);
          setRound((r) => r + 1);
        }
      }
    } else {
      session.registerWrong(
        {
          prompt: `Eshitilgan tartib (${picked.length + 1}-so'z)`,
          userAnswer: word,
          correctAnswer: expected,
        },
        true
      );
      setPicked([]);
    }
  };

  return (
    <div className="ios-glass-card rounded-3xl p-6 space-y-5 text-center">
      <div className="flex items-center justify-between text-xs text-white/75">
        <span>Bosqich {round}/{TOTAL_ROUNDS} · {sequence.length} so‘z</span>
        <span className="font-bold text-white">
          {speaking ? 'Tinglang...' : `Tanlandi: ${picked.length}/${sequence.length}`}
        </span>
      </div>

      <button
        type="button"
        onClick={() => void speakSequence()}
        disabled={speaking}
        className="w-full min-h-[52px] rounded-2xl ios-glass-subtle flex items-center justify-center gap-2 text-sm font-bold text-white hover:border-white/35 cursor-pointer disabled:opacity-50"
      >
        <Volume2 className="w-5 h-5" strokeWidth={2} />
        <span>{speaking ? 'O‘qilmoqda...' : 'Qayta tinglash'}</span>
      </button>

      <div className="grid grid-cols-2 gap-2.5">
        {options.map((word) => {
          const orderIdx = picked.indexOf(word);
          return (
            <button
              key={word}
              type="button"
              disabled={speaking || orderIdx !== -1}
              onClick={() => handleSelectWord(word)}
              className={`min-h-[50px] rounded-2xl px-3 text-sm font-bold transition cursor-pointer ${
                orderIdx !== -1
                  ? 'bg-white text-black'
                  : 'ios-glass-subtle text-white hover:border-white/35'
              }`}
            >
              {orderIdx !== -1 ? `${orderIdx + 1}. ${word}` : word}
            </button>
          );
        })}
      </div>
    </div>
  );
};
