import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { WORDS } from '../data/words';
import { speakEnglish } from '../lib/audio';
import {
  calculateTranscriptSimilarity,
  selectSpacedRepetitionWords,
} from '../lib/logic';
import { musicEngine } from '../lib/music';
import { useLingoStore } from '../store/useLingoStore';
import type { GameComponentProps } from './types';

interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResult>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

const TOTAL_WORDS = 6;

export const PronunciationGame: React.FC<GameComponentProps> = ({ session }) => {
  const wordProgress = useLingoStore((s) => s.wordProgress);
  const items = useMemo(
    () => selectSpacedRepetitionWords(WORDS, wordProgress, session.difficulty, TOTAL_WORDS),
    [session.difficulty] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const SpeechRecognitionCtor = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return w.SpeechRecognition || w.webkitSpeechRecognition || null;
  }, []);

  const [idx, setIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [matchScore, setMatchScore] = useState<number | null>(null);
  const [speechFailed, setSpeechFailed] = useState(!SpeechRecognitionCtor);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const current = items[idx];

  const { setProgress } = session;

  useEffect(() => {
    setProgress(idx, TOTAL_WORDS);
  }, [idx, setProgress]);

  useEffect(() => {
    if (!listening) return;
    musicEngine.pushDuck();
    return () => {
      musicEngine.popDuck();
    };
  }, [listening]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const advance = () => {
    if (idx + 1 >= TOTAL_WORDS) {
      session.completeGame();
    } else {
      setIdx((i) => i + 1);
      setTranscript(null);
      setMatchScore(null);
    }
  };

  const handleRecord = () => {
    if (!SpeechRecognitionCtor || !current || listening || session.isPaused) return;
    try {
      const rec = new SpeechRecognitionCtor();
      recognitionRef.current = rec;
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      setListening(true);
      setTranscript(null);
      setMatchScore(null);

      rec.onresult = (event) => {
        const spoken = event.results[0]?.[0]?.transcript || '';
        const sim = calculateTranscriptSimilarity(spoken, current.en);
        setTranscript(spoken);
        setMatchScore(sim);
        setListening(false);

        if (sim >= 65) {
          session.registerCorrect(Math.max(70, sim), current.id);
        } else {
          session.registerWrong(
            {
              prompt: current.en,
              userAnswer: spoken || 'Tushunarsiz ovoz',
              correctAnswer: current.en,
              audioText: current.en,
            },
            current.id,
            true
          );
        }
      };

      rec.onerror = () => {
        setListening(false);
        setSpeechFailed(true);
      };

      rec.onend = () => {
        setListening(false);
      };

      rec.start();
    } catch {
      setListening(false);
      setSpeechFailed(true);
    }
  };

  const handleSelfRate = (good: boolean) => {
    if (!current) return;
    if (good) {
      session.registerCorrect(85, current.id);
    } else {
      session.registerWrong(
        {
          prompt: current.en,
          userAnswer: 'Qayta mashq kerak',
          correctAnswer: `${current.en} (${current.ipa})`,
          audioText: current.en,
        },
        current.id,
        true
      );
    }
    advance();
  };

  if (!current) return null;

  return (
    <div className="flex-1 flex flex-col justify-between space-y-5">
      <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
        <span>So‘zni aniq talaffuz qiling</span>
        <span className="font-mono-nums font-bold text-white">
          {idx + 1}/{TOTAL_WORDS}
        </span>
      </div>

      <div className="card-surface p-6 text-center space-y-3">
        <span className="text-xs text-[#34D399] font-semibold">
          {current.level} · {current.category}
        </span>
        <h3 className="text-3xl font-extrabold text-white tracking-tight">
          {current.en}
        </h3>
        <div className="text-sm font-mono-nums text-[#9CA3AF]">{current.ipa}</div>
        <div className="text-sm font-bold text-[#C8F53A]">{current.uz}</div>

        <button
          type="button"
          onClick={() => speakEnglish(current.en, 0.88)}
          className="mx-auto mt-2 inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full bg-[#2A2B35] text-white text-xs font-bold hover:text-[#C8F53A] active:scale-[0.96] transition cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          <span>Namunani tinglash</span>
        </button>
      </div>

      {/* Waveform + Mic / Fallback */}
      <div className="card-surface p-5 flex flex-col items-center space-y-4">
        <div className="flex items-center justify-center gap-1.5 h-10" aria-hidden="true">
          {Array.from({ length: 11 }).map((_, i) => (
            <motion.div
              key={i}
              animate={
                listening
                  ? { height: [10, 14 + ((i * 7) % 24), 10] }
                  : { height: 8 }
              }
              transition={{
                repeat: listening ? Infinity : 0,
                duration: 0.45 + (i % 4) * 0.1,
                ease: 'easeInOut',
              }}
              className={`w-1.5 rounded-full ${
                listening ? 'bg-[#C8F53A]' : 'bg-white/15'
              }`}
            />
          ))}
        </div>

        {!speechFailed ? (
          <>
            <button
              type="button"
              onClick={handleRecord}
              disabled={listening || matchScore !== null}
              aria-label="Mikrofon bilan yozish"
              className={`w-20 h-20 rounded-full flex items-center justify-center transition active:scale-[0.94] cursor-pointer ${
                listening
                  ? 'bg-rose-500 text-white shadow-[0_0_25px_rgba(244,63,94,0.45)]'
                  : 'bg-[#C8F53A] text-[#14151C] shadow-[0_10px_25px_rgba(200,245,58,0.28)]'
              } disabled:opacity-50`}
            >
              {listening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
            </button>
            <p className="text-xs text-[#9CA3AF]">
              {listening
                ? 'Tinglanmoqda... So‘zni ayting'
                : 'Mikrofon tugmasini bosib talaffuz qiling'}
            </p>
          </>
        ) : (
          <div className="w-full space-y-3 text-center">
            <p className="text-xs text-[#FB923C] leading-relaxed">
              Brauzerda ovoz aniqlash mavjud emas — o‘zingiz ovoz chiqarib ayting va natijani belgilang:
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSelfRate(false)}
                className="min-h-[46px] rounded-2xl bg-[#2A2B35] text-white font-bold text-xs active:scale-[0.96] cursor-pointer"
              >
                Qayta urinaman
              </button>
              <button
                type="button"
                onClick={() => handleSelfRate(true)}
                className="min-h-[46px] rounded-2xl bg-[#C8F53A] text-[#14151C] font-extrabold text-xs active:scale-[0.96] cursor-pointer"
              >
                Yaxshi aytdim ✅
              </button>
            </div>
          </div>
        )}

        {matchScore !== null && (
          <div className="w-full bg-[#14151C] rounded-2xl p-4 border border-white/[0.06] text-center space-y-2">
            <div className="text-xs text-[#9CA3AF]">
              Eshitilgan: <span className="text-white font-bold">“{transcript}”</span>
            </div>
            <div
              className={`text-xl font-extrabold font-mono-nums ${
                matchScore >= 65 ? 'text-[#C8F53A]' : 'text-rose-400'
              }`}
            >
              Moslik: {matchScore}%
            </div>
            <button
              type="button"
              onClick={advance}
              className="w-full min-h-[44px] rounded-full bg-[#C8F53A] text-[#14151C] font-extrabold text-sm cursor-pointer"
            >
              {idx + 1 >= TOTAL_WORDS ? 'Natijani ko‘rish' : 'Keyingi so‘z'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
