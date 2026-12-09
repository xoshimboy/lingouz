import React, { useEffect, useRef, useState } from 'react';
import { Emoji } from '../../Emoji';
import { playMemorySfx } from '../../../lib/memoryAudio';
import type { MemoryGameComponentProps } from '../memoryGameTypes';

const EMOJI_POOL = ['🍎', '🚗', '🐶', '🌙', '⚽', '🎹', '🔔', '🧠', '⭐', '🏆', '🔥', '🎯'];

interface CardItem {
  uid: number;
  symbol: string;
  flipped: boolean;
  matched: boolean;
}

export const MemoryMatchGame: React.FC<MemoryGameComponentProps> = ({ session }) => {
  const pairCount =
    session.difficulty === 'easy' ? 6 : session.difficulty === 'hard' ? 10 : 8;
  const colsClass =
    session.difficulty === 'easy' ? 'grid-cols-3' : 'grid-cols-4';

  const [cards, setCards] = useState<CardItem[]>(() => {
    const picked = [...EMOJI_POOL].sort(() => Math.random() - 0.5).slice(0, pairCount);
    return [...picked, ...picked]
      .sort(() => Math.random() - 0.5)
      .map((symbol, idx) => ({ uid: idx, symbol, flipped: false, matched: false }));
  });
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    session.setProgress(matchedPairs, pairCount);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [matchedPairs, pairCount, session]);

  const handleFlip = (uid: number) => {
    if (session.isPaused || locked) return;
    const target = cards.find((c) => c.uid === uid);
    if (!target || target.flipped || target.matched) return;

    playMemorySfx('flip', session.muted);
    const updated = cards.map((c) => (c.uid === uid ? { ...c, flipped: true } : c));
    setCards(updated);

    const nextSel = [...selectedIds, uid];
    setSelectedIds(nextSel);

    if (nextSel.length === 2) {
      setLocked(true);
      setAttempts((a) => a + 1);
      const [firstId, secondId] = nextSel;
      const first = updated.find((c) => c.uid === firstId)!;
      const second = updated.find((c) => c.uid === secondId)!;

      if (first.symbol === second.symbol) {
        playMemorySfx('match', session.muted);
        const nextMatched = matchedPairs + 1;
        timerRef.current = window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.uid === firstId || c.uid === secondId ? { ...c, matched: true } : c
            )
          );
          setSelectedIds([]);
          setLocked(false);
          setMatchedPairs(nextMatched);
          session.registerCorrect(110);
          session.setStage(nextMatched);
          if (nextMatched >= pairCount) {
            window.setTimeout(() => {
              session.completeGame({
                correctCount: pairCount,
                totalCount: Math.max(pairCount, attempts + 1),
                stageReached: pairCount,
              });
            }, 350);
          }
        }, 280);
      } else {
        timerRef.current = window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.uid === firstId || c.uid === secondId ? { ...c, flipped: false } : c
            )
          );
          setSelectedIds([]);
          setLocked(false);
          session.registerWrong(
            {
              prompt: `Juftlik mos kelmadi (${first.symbol} va ${second.symbol})`,
              userAnswer: `${first.symbol} + ${second.symbol}`,
              correctAnswer: 'Bir xil juftlik',
            },
            attempts > pairCount + 3
          );
        }, 620);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-white/70 px-1">
        <span>
          Topildi: <strong className="text-white font-mono-nums">{matchedPairs}/{pairCount}</strong>
        </span>
        <span>
          Urinishlar: <strong className="text-white font-mono-nums">{attempts}</strong>
        </span>
      </div>

      <div className={`grid ${colsClass} gap-2.5`}>
        {cards.map((card) => {
          const revealed = card.flipped || card.matched;
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(card.uid)}
              disabled={revealed || locked}
              aria-label={revealed ? `Karta ${card.symbol}` : 'Yopiq karta'}
              className="perspective-1000 aspect-square min-h-[64px] cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
            >
              <div
                className={`relative w-full h-full transition-transform duration-300 transform-style-3d ${
                  revealed ? 'rotate-y-180' : ''
                }`}
              >
                <div className="absolute inset-0 backface-hidden rounded-2xl ios-glass-card flex items-center justify-center text-white/35 text-lg font-extrabold hover:border-white/35 transition">
                  ?
                </div>
                <div
                  className={`absolute inset-0 backface-hidden rotate-y-180 rounded-2xl flex items-center justify-center text-3xl sm:text-4xl transition ${
                    card.matched
                      ? 'bg-white/20 border-2 border-white shadow-[0_0_20px_rgba(255,255,255,0.3)]'
                      : 'ios-glass-card border-white/40'
                  }`}
                >
                  <Emoji symbol={card.symbol} fontOnly />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
