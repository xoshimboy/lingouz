import React, { useMemo, useState } from 'react';
import { Bookmark, Search, Volume2 } from 'lucide-react';
import { WORDS } from '../../data/words';
import { speakEnglish } from '../../lib/audio';
import { useLingoStore } from '../../store/useLingoStore';
import type { CEFRLevel } from '../../types';
import { Emoji } from '../Emoji';

type DictFilter = 'all' | 'saved' | 'mastered';

const LEVELS: Array<'all' | CEFRLevel> = ['all', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const DictionaryScreen: React.FC = () => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DictFilter>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | CEFRLevel>('all');

  const bookmarkedWords = useLingoStore((s) => s.bookmarkedWords);
  const masteredWords = useLingoStore((s) => s.masteredWords);
  const toggleBookmarkWord = useLingoStore((s) => s.toggleBookmarkWord);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORDS.filter((w) => {
      if (filter === 'saved' && !bookmarkedWords.includes(w.id)) return false;
      if (filter === 'mastered' && !masteredWords.includes(w.id)) return false;
      if (levelFilter !== 'all' && w.level !== levelFilter) return false;
      if (q) {
        return (
          w.en.toLowerCase().includes(q) ||
          w.uz.toLowerCase().includes(q) ||
          w.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [bookmarkedWords, filter, levelFilter, masteredWords, query]);

  return (
    <div className="space-y-4 pb-[118px]">
      <header className="sticky top-0 z-30 -mx-4 px-4 py-3 bg-[#14151C]/80 backdrop-blur-xl border-b border-white/[0.04] flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
          <span>Lug‘at</span>
          <Emoji symbol="📖" className="text-xl" />
        </h1>
        <span className="text-xs font-bold font-mono-nums text-[#C8F53A]">
          {WORDS.length} ta so‘z
        </span>
      </header>

      <div className="h-6" aria-hidden="true" />

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#9CA3AF] absolute left-4 top-1/2 -translate-y-1/2" />
        <label htmlFor="dict-search" className="sr-only">
          So‘z qidirish
        </label>
        <input
          id="dict-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Inglizcha yoki o‘zbekcha qidiring..."
          className="w-full min-h-[46px] pl-11 pr-4 rounded-2xl bg-[#1E2029] border border-white/[0.08] text-sm text-white placeholder:text-[#9CA3AF]/60 focus:outline-none focus:border-[#C8F53A]"
        />
      </div>

      {/* Filter Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#1E2029] border border-white/[0.05]">
        {[
          { id: 'all' as const, label: 'Barchasi' },
          { id: 'saved' as const, label: `Saqlangan (${bookmarkedWords.length})` },
          { id: 'mastered' as const, label: `O‘zlashtirilgan (${masteredWords.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`min-h-[38px] rounded-xl text-[11px] font-bold transition cursor-pointer ${
              filter === item.id
                ? 'bg-[#C8F53A] text-[#14151C]'
                : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Level Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {LEVELS.map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => setLevelFilter(lvl)}
            className={`min-h-[36px] px-3.5 rounded-full text-xs font-bold shrink-0 cursor-pointer transition ${
              levelFilter === lvl
                ? 'bg-[#2A2B35] text-[#C8F53A] border border-[#C8F53A]/40'
                : 'bg-[#1E2029] text-[#9CA3AF] border border-white/[0.05]'
            }`}
          >
            {lvl === 'all' ? 'Barcha daraja' : lvl}
          </button>
        ))}
      </div>

      {/* Word List */}
      {filtered.length === 0 ? (
        <div className="card-surface p-6 text-center text-sm text-[#9CA3AF]">
          Mos keladigan so‘z topilmadi.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.slice(0, 60).map((w) => {
            const saved = bookmarkedWords.includes(w.id);
            const mastered = masteredWords.includes(w.id);
            return (
              <div
                key={w.id}
                className="card-surface p-4 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-white">{w.en}</h3>
                    <span className="text-[11px] font-mono-nums text-[#9CA3AF]">{w.ipa}</span>
                    {mastered && <Emoji symbol="✅" className="text-xs" />}
                  </div>
                  <p className="text-sm font-bold text-[#C8F53A]">{w.uz}</p>
                  <p className="text-xs text-[#9CA3AF] leading-relaxed">{w.example}</p>
                  <span className="text-[11px] text-[#9CA3AF]/70 block">
                    {w.level} · {w.category}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => speakEnglish(w.en)}
                    aria-label={`${w.en} talaffuzini tinglash`}
                    className="w-10 h-10 rounded-xl bg-[#14151C] border border-white/[0.06] flex items-center justify-center text-white hover:text-[#C8F53A] cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBookmarkWord(w.id)}
                    aria-label={saved ? 'Saqlangandan olib tashlash' : 'Saqlash'}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition ${
                      saved
                        ? 'bg-[#C8F53A] text-[#14151C]'
                        : 'bg-[#14151C] border border-white/[0.06] text-[#9CA3AF]'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
