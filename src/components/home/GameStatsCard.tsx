import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { GAME_META_MAP } from '../../data/gamesMeta';
import type { GameId, GameStat } from '../../types';
import { Emoji } from '../Emoji';

interface GameStatsCardProps {
  gamesPlayed: number;
  gamesWon: number;
  gameStats: Record<GameId, GameStat>;
  onGoToGames: () => void;
}

export const GameStatsCard: React.FC<GameStatsCardProps> = ({
  gamesPlayed,
  gamesWon,
  gameStats,
  onGoToGames,
}) => {
  const winRate = gamesPlayed > 0 ? Math.round((gamesWon / gamesPlayed) * 100) : 0;

  // Determine favorite game (most played) and highest single score
  let favoriteId: GameId | null = null;
  let maxPlayed = 0;
  let topScore = 0;

  for (const id of Object.keys(gameStats) as GameId[]) {
    const st = gameStats[id];
    if (st.played > maxPlayed) {
      maxPlayed = st.played;
      favoriteId = id;
    }
    if (st.highScore > topScore) {
      topScore = st.highScore;
    }
  }

  const favMeta = favoriteId ? GAME_META_MAP[favoriteId] : null;
  const radius = 26;
  const circ = 2 * Math.PI * radius;
  const offset = circ * (1 - winRate / 100);

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: 0.12 }}
      className="card-surface p-5 space-y-4"
      aria-label="O'yin statistikasi"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <span>O‘yin statistikasi</span>
          <Emoji symbol="🎮" className="text-lg" />
        </h3>
        {gamesPlayed > 0 && (
          <button
            type="button"
            onClick={onGoToGames}
            className="text-xs font-semibold text-[#C8F53A] hover:underline min-h-[36px] px-1 cursor-pointer"
          >
            O‘yinlarga o‘tish
          </button>
        )}
      </div>

      {gamesPlayed === 0 ? (
        <div className="bg-[#14151C] rounded-2xl p-4 border border-white/[0.04] text-center space-y-3">
          <p className="text-sm text-[#9CA3AF]">
            Hali o‘yin o‘ynalmagan, birinchi o‘yinni boshlang!
          </p>
          <button
            type="button"
            onClick={onGoToGames}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#C8F53A] text-[#14151C] font-bold text-sm active:scale-[0.96] transition cursor-pointer"
          >
            <span>Birinchi o‘yinni boshlash</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="6"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke="#C8F53A"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={offset}
                />
              </svg>
              <span className="absolute text-xs font-extrabold text-white font-mono-nums">
                {winRate}%
              </span>
            </div>

            <div className="space-y-1">
              <div className="text-xs text-[#9CA3AF]">
                O‘ynalgan: <span className="text-white font-bold font-mono-nums">{gamesPlayed}</span>
                {' · '}
                Yutilgan: <span className="text-[#C8F53A] font-bold font-mono-nums">{gamesWon}</span>
              </div>
              {favMeta && (
                <div className="text-xs text-[#9CA3AF] flex items-center gap-1">
                  <span>Eng yaxshi o‘yin:</span>
                  <span className="text-white font-semibold inline-flex items-center gap-1">
                    <Emoji symbol={favMeta.emoji} className="text-sm" />
                    {favMeta.title}
                  </span>
                </div>
              )}
              <div className="text-xs text-[#9CA3AF]">
                Eng yuqori ball:{' '}
                <span className="text-[#FB923C] font-bold font-mono-nums">{topScore}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.section>
  );
};
