import React, { useEffect, useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { WORDS } from '../data/words';
import { playSound, speakEnglish } from '../lib/audio';
import { getDifficultyConfig, selectSpacedRepetitionWords } from '../lib/logic';
import { useLingoStore } from '../store/useLingoStore';
import type { GameComponentProps } from './types';

interface MemoryCard {
  uid: string;
  wordId: string;
  text: string;
  lang: 'en' | 'uz';
  matched: boolean;
}

export const MemoryMatchGame: React.FC<GameComponentProps> = ({ session }) => {
  const wordProgress = useLingoStore((s) => s.wordProgress);
  const muted = useLingoStore((s) => s.muted);
  const config = getDifficultyConfig(session.difficulty);
  const pairCount = (config.gridRows * config.gridCols) / 2;

  const initialCards = useMemo(() => {
    const chosen = selectSpacedRepetitionWords(WORDS, wordProgress, session.difficulty, pairCount);
    const list: MemoryCard[] = [];
    chosen.forEach((w) => {
      list.push({ uid: `${w.id}-en`, wordId: w.id, text: w.en, lang: 'en', matched: false });
      list.push({ uid: `${w.id}-uz`, wordId: w.id, text: w.uz, lang: 'uz', matched: false });
    });
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }, [pairCount, session.difficulty]); // eslint-disable-line react-hooks/exhaustive-deps

  const [cards, setCards] = useState<MemoryCard[]>(initialCards);
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const { setProgress } = session;

  useEffect(() => {
    const matchedPairs = cards.filter((c) => c.matched).length / 2;
    setProgress(matchedPairs, pairCount);
  }, [cards, pairCount, setProgress]);

  const handleFlip = (card: MemoryCard) => {
    if (session.isPaused || locked || card.matched || flippedIds.includes(card.uid)) {
      return;
    }

    playSound('flip', muted);
    if (card.lang === 'en') {
      speakEnglish(card.text, 0.95);
    }

    const nextFlipped = [...flippedIds, card.uid];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      setLocked(true);
      const [firstId, secondId] = nextFlipped;
      const first = cards.find((c) => c.uid === firstId)!;
      const second = cards.find((c) => c.uid === secondId)!;

      if (first.wordId === second.wordId && first.lang !== second.lang) {
        const updated = cards.map((c) =>
          c.wordId === first.wordId ? { ...c, matched: true } : c
        );
        setCards(updated);
        setFlippedIds([]);
        setLocked(false);

        const timeBonus = Math.max(0, 40 - Math.floor(session.elapsedSec / 2));
        session.registerCorrect(80 + timeBonus, first.wordId);

        if (updated.every((c) => c.matched)) {
          setTimeout(() => session.completeGame(), 380);
        }
      } else {
        setTimeout(() => {
          setFlippedIds([]);
          setLocked(false);
          const enCard = first.lang === 'en' ? first : second;
          const uzCard = first.lang === 'uz' ? first : second;
          session.registerWrong(
            {
              prompt: `${first.text} ↔ ${second.text}`,
              userAnswer: 'Mos kelmadi',
              correctAnswer: `${enCard.text} (${uzCard.text} emas)`,
              audioText: enCard.lang === 'en' ? enCard.text : undefined,
            },
            first.wordId,
            true
          );
        }, 680);
      }
    }
  };

  const colsClass = config.gridCols === 5 ? 'grid-cols-4 sm:grid-cols-5' : 'grid-cols-4';

  return (
    <div className="flex-1 flex flex-col justify-between space-y-4">
      <div className="flex items-center justify-between text-xs text-[#9CA3AF] px-1">
        <span>Inglizcha va o‘zbekcha juftliklarni toping</span>
        <span className="font-mono-nums font-bold text-white">
          Urinishlar: {moves}
        </span>
      </div>

      <div className={`grid ${colsClass} gap-2.5 flex-1 content-center`}>
        {cards.map((card) => {
          const isRevealed = card.matched || flippedIds.includes(card.uid);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(card)}
              disabled={card.matched}
              aria-label={isRevealed ? card.text : 'Yopiq karta'}
              className="perspective-1000 h-[76px] sm:h-[84px] w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C8F53A]"
            >
              <div
                className={`relative w-full h-full transition-transform duration-300 transform-style-3d ${
                  isRevealed ? 'rotate-y-180' : ''
                }`}
              >
                {/* Back of card */}
                <div className="absolute inset-0 backface-hidden rounded-2xl bg-[#1E2029] border border-white/[0.08] flex items-center justify-center shadow-inner">
                  <span className="text-lg font-extrabold text-[#C8F53A]/70">?</span>
                </div>

                {/* Front of card */}
                <div
                  className={`absolute inset-0 backface-hidden rotate-y-180 rounded-2xl p-1.5 flex flex-col items-center justify-center text-center border ${
                    card.matched
                      ? 'bg-[#C8F53A]/15 border-[#C8F53A]/55 text-[#C8F53A]'
                      : 'bg-[#2A2B35] border-white/15 text-white'
                  }`}
                >
                  <span className="text-[11px] sm:text-xs font-bold leading-tight line-clamp-2 break-words">
                    {card.text}
                  </span>
                  {card.lang === 'en' && (
                    <Volume2 className="w-3 h-3 mt-1 opacity-60 shrink-0" />
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
