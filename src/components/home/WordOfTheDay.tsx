import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Bookmark, Volume2 } from 'lucide-react';
import { WORDS } from '../../data/words';
import { getTodayDateString, hashDateSeed } from '../../lib/logic';
import { speakEnglish } from '../../lib/audio';
import { Emoji } from '../Emoji';

interface WordOfTheDayProps {
  bookmarkedWords: string[];
  onToggleBookmark: (wordId: string) => void;
}

export const WordOfTheDay: React.FC<WordOfTheDayProps> = ({
  bookmarkedWords,
  onToggleBookmark,
}) => {
  const word = useMemo(() => {
    const today = getTodayDateString();
    const b1Plus = WORDS.filter((w) => ['B1', 'B2', 'C1'].includes(w.level));
    const pool = b1Plus.length > 0 ? b1Plus : WORDS;
    const idx = hashDateSeed(`wotd-${today}`) % pool.length;
    return pool[idx];
  }, []);

  const isSaved = bookmarkedWords.includes(word.id);

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: 0.24 }}
      className="card-surface p-5 space-y-3.5"
      aria-label="Bugungi so'z"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <span>Bugungi so‘z</span>
          <Emoji symbol="💡" className="text-lg" />
        </h3>
        <span className="text-xs font-semibold text-[#9CA3AF]">
          {word.level} · {word.category}
        </span>
      </div>

      <div className="bg-[#14151C] rounded-2xl p-4 border border-white/[0.04] space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-2xl font-extrabold text-white tracking-tight">
              {word.en}
            </div>
            <div className="text-xs text-[#9CA3AF] font-mono-nums mt-0.5">{word.ipa}</div>
            <div className="text-sm font-bold text-[#C8F53A] mt-1.5">{word.uz}</div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => speakEnglish(word.en)}
              aria-label={`${word.en} talaffuzini tinglash`}
              className="w-11 h-11 rounded-2xl bg-[#2A2B35] text-white hover:text-[#C8F53A] flex items-center justify-center active:scale-[0.94] transition cursor-pointer"
            >
              <Volume2 className="w-5 h-5" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => onToggleBookmark(word.id)}
              aria-label={isSaved ? 'Saqlangandan olib tashlash' : 'So‘zni saqlash'}
              className={`min-h-[44px] px-3.5 rounded-2xl flex items-center gap-1.5 text-xs font-bold active:scale-[0.95] transition cursor-pointer ${
                isSaved
                  ? 'bg-[#C8F53A] text-[#14151C]'
                  : 'bg-[#2A2B35] text-white/85 hover:text-white'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} strokeWidth={2} />
              <span>{isSaved ? 'Saqlangan' : 'Saqlash'}</span>
            </button>
          </div>
        </div>

        <div className="pt-2.5 border-t border-white/[0.06] space-y-1">
          <p className="text-xs text-white/90 leading-relaxed">“{word.example}”</p>
          <p className="text-xs text-[#9CA3AF]">{word.exampleUz}</p>
        </div>
      </div>
    </motion.section>
  );
};
