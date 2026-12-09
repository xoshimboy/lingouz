import type { GameCategory, GameId } from '../types';

export interface GameMeta {
  id: GameId;
  title: string;
  shortDesc: string;
  emoji: string;
  gradient: string;
  accentHex: string;
  category: Exclude<GameCategory, 'all'>;
  xpRange: string;
  tag?: 'YANGI' | 'Mashhur';
}

export const GAMES_META: GameMeta[] = [
  {
    id: 'memory-match',
    title: 'Xotira kartalari',
    shortDesc: 'Inglizcha va o‘zbekcha juftliklarni toping',
    emoji: '🧠',
    gradient: 'from-[#8B5CF6]/35 via-[#6D28D9]/20 to-[#1E2029]',
    accentHex: '#8B5CF6',
    category: 'vocabulary',
    xpRange: '50–120 XP',
    tag: 'Mashhur',
  },
  {
    id: 'speed-quiz',
    title: 'Tezkor test',
    shortDesc: '10 soniyada to‘g‘ri tarjimani tanlang',
    emoji: '⚡',
    gradient: 'from-[#C8F53A]/30 via-[#84CC16]/15 to-[#1E2029]',
    accentHex: '#C8F53A',
    category: 'vocabulary',
    xpRange: '60–150 XP',
    tag: 'Mashhur',
  },
  {
    id: 'listening-dictation',
    title: 'Eshitib yoz',
    shortDesc: 'Talaffuzni tinglab so‘zni aniq yozing',
    emoji: '🎧',
    gradient: 'from-[#38BDF8]/35 via-[#0284C7]/20 to-[#1E2029]',
    accentHex: '#38BDF8',
    category: 'listening',
    xpRange: '60–140 XP',
  },
  {
    id: 'word-scramble',
    title: "So'z topish",
    shortDesc: 'Harflarni tering yoki 5 harfli Wordle o‘ynang',
    emoji: '🔤',
    gradient: 'from-[#FB923C]/35 via-[#EA580C]/20 to-[#1E2029]',
    accentHex: '#FB923C',
    category: 'vocabulary',
    xpRange: '55–140 XP',
    tag: 'YANGI',
  },
  {
    id: 'sentence-builder',
    title: 'Gap tuzish',
    shortDesc: 'So‘zlarni surib to‘g‘ri inglizcha gap tuzing',
    emoji: '🧩',
    gradient: 'from-[#A78BFA]/35 via-[#7C3AED]/20 to-[#1E2029]',
    accentHex: '#A78BFA',
    category: 'grammar',
    xpRange: '65–150 XP',
  },
  {
    id: 'pronunciation-coach',
    title: 'Talaffuz',
    shortDesc: 'Mikrofonga gapirib talaffuzingizni tekshiring',
    emoji: '🎤',
    gradient: 'from-[#34D399]/30 via-[#059669]/20 to-[#1E2029]',
    accentHex: '#34D399',
    category: 'pronunciation',
    xpRange: '50–130 XP',
    tag: 'YANGI',
  },
  {
    id: 'true-false-blitz',
    title: "To'g'ri yoki noto'g'ri",
    shortDesc: '60 soniyada kartalarni chap yoki o‘ngga suring',
    emoji: '✅',
    gradient: 'from-[#F472B6]/30 via-[#DB2777]/20 to-[#1E2029]',
    accentHex: '#F472B6',
    category: 'vocabulary',
    xpRange: '50–160 XP',
    tag: 'Mashhur',
  },
];

export const GAME_META_MAP: Record<GameId, GameMeta> = GAMES_META.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GameId, GameMeta>
);
