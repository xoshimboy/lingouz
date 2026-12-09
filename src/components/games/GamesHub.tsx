import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Lock, Play } from 'lucide-react';
import { Emoji } from '../Emoji';
import { gamesRegistry } from '../../games/gamesRegistry';
import {
  calculateLevel,
  getDailyGameId,
  getDifficultyConfig,
  getTodayDateString,
} from '../../lib/logic';
import { useLingoStore } from '../../store/useLingoStore';
import type { Difficulty, GameCategory, GameId } from '../../types';

interface GamesHubProps {
  onLaunchGame: (gameId: GameId, isDailyBonus: boolean) => void;
}

const CATEGORIES: Array<{ id: GameCategory; label: string }> = [
  { id: 'all', label: 'Barchasi' },
  { id: 'vocabulary', label: "So'z boyligi" },
  { id: 'listening', label: 'Tinglash' },
  { id: 'grammar', label: 'Grammatika' },
  { id: 'pronunciation', label: 'Talaffuz' },
];

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

export const GamesHub: React.FC<GamesHubProps> = ({ onLaunchGame }) => {
  const [category, setCategory] = useState<GameCategory>('all');

  const user = useLingoStore((s) => s.user);
  const stats = useLingoStore((s) => s.stats);
  const gameStats = useLingoStore((s) => s.gameStats);
  const history = useLingoStore((s) => s.history);
  const achievements = useLingoStore((s) => s.achievements);
  const selectedDifficulty = useLingoStore((s) => s.selectedDifficulty);
  const setSelectedDifficulty = useLingoStore((s) => s.setSelectedDifficulty);
  const winterMode = useLingoStore((s) => s.winterMode);
  const winterBonusPct = useLingoStore((s) => s.serverMeta.winterBonusPct);
  const gameImages = useLingoStore((s) => s.gameImages);

  const levelInfo = calculateLevel(user.xp);
  const dailyGameId = useMemo(
    () => getDailyGameId(getTodayDateString(), gamesRegistry.map((g) => g.id)),
    []
  );
  const dailyGame = gamesRegistry.find((g) => g.id === dailyGameId) || gamesRegistry[0];

  const highestScore = useMemo(() => {
    return Object.values(gameStats).reduce((max, s) => Math.max(max, s.highScore), 0);
  }, [gameStats]);

  const filteredGames = useMemo(() => {
    if (category === 'all') return gamesRegistry;
    return gamesRegistry.filter((g) => g.category === category);
  }, [category]);

  return (
    <div className="space-y-5 pb-[118px]">
      {/* Header */}
      <header className="sticky top-0 z-30 -mx-4 px-4 py-3 bg-[#14151C]/80 backdrop-blur-xl border-b border-white/[0.04] flex items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
          <span>O‘yinlar</span>
          <Emoji symbol="🎮" className="text-xl" />
        </h1>
        <div className="flex items-center gap-2">
          <div className="min-h-[38px] px-3 rounded-full bg-[#1E2029] border border-white/[0.07] flex items-center gap-1.5 text-xs font-bold text-white font-mono-nums">
            <Emoji symbol="💎" className="text-sm" />
            <span>{user.coins}</span>
          </div>
          <div className="min-h-[38px] px-3 rounded-full bg-[#1E2029] border border-white/[0.07] flex items-center gap-1.5 text-xs font-bold text-white font-mono-nums">
            <Emoji symbol="🔥" className="text-sm" />
            <span>{user.streak}</span>
          </div>
        </div>
      </header>

      <div className="h-6" aria-hidden="true" />

      {/* Hero Daily Game Card */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[24px] p-5 border border-white/[0.08] bg-gradient-to-br from-[#262938] via-[#1E2029] to-[#171820]"
        aria-label="Kunlik o'yin"
      >
        <div
          className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#C8F53A]/15 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#C8F53A]">
              <span className="inline-flex items-center gap-1">
                Kunlik o‘yin <Emoji symbol="⚡" />
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#FB923C]">x2 XP bonus</span>
              {winterMode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#38BDF8]">❄️ +{winterBonusPct}% qishki bonus</span>
                </>
              )}
            </div>
            <h2 className="text-xl font-extrabold text-white truncate">{dailyGame.title}</h2>
            <p className="text-xs text-[#9CA3AF] leading-relaxed line-clamp-2">
              {dailyGame.shortDesc}
            </p>
            <button
              type="button"
              onClick={() => onLaunchGame(dailyGame.id, true)}
              className="mt-1 inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#C8F53A] text-[#14151C] font-extrabold text-sm hover:brightness-105 active:scale-[0.96] transition cursor-pointer shadow-[0_8px_20px_rgba(200,245,58,0.22)]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Boshlash</span>
            </button>
          </div>
          <div
            className={`w-20 h-20 rounded-3xl overflow-hidden bg-gradient-to-br ${dailyGame.gradient} border border-white/10 flex items-center justify-center shrink-0`}
          >
            {gameImages[dailyGame.id] ? (
              <img
                src={gameImages[dailyGame.id]}
                alt={dailyGame.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <Emoji symbol={dailyGame.emoji} className="text-4xl" />
            )}
          </div>
        </div>
      </motion.section>

      {/* Player Summary Strip */}
      <section className="card-surface p-4 space-y-3" aria-label="O'yinchi xulosasi">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-white">
            {levelInfo.level} — {levelInfo.title}
          </span>
          <span className="font-mono-nums text-[#C8F53A] font-bold">{user.xp} XP</span>
        </div>
        <div className="h-2 w-full rounded-full bg-white/[0.07] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#C8F53A] transition-all duration-500"
            style={{ width: `${levelInfo.progressPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-[#9CA3AF] pt-0.5">
          <span>
            Yutilgan o‘yinlar:{' '}
            <strong className="text-white font-mono-nums">{stats.gamesWon}</strong>
          </span>
          <span>
            Eng yuqori ball:{' '}
            <strong className="text-[#FB923C] font-mono-nums">{highestScore}</strong>
          </span>
        </div>
      </section>

      {/* Difficulty Selector */}
      <section className="space-y-2" aria-label="Qiyinlik darajasi">
        <span className="text-xs font-semibold text-[#9CA3AF] px-0.5">Qiyinlik darajasi</span>
        <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-[#1E2029] border border-white/[0.05]">
          {DIFFICULTIES.map((diff) => {
            const cfg = getDifficultyConfig(diff);
            const active = selectedDifficulty === diff;
            return (
              <button
                key={diff}
                type="button"
                onClick={() => setSelectedDifficulty(diff)}
                className={`min-h-[44px] px-2 py-1.5 rounded-xl text-center transition active:scale-[0.96] cursor-pointer ${
                  active
                    ? 'bg-[#C8F53A] text-[#14151C]'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                <div className="text-xs font-extrabold">{cfg.label}</div>
                <div
                  className={`text-[10px] font-medium ${
                    active ? 'text-[#14151C]/80' : 'text-[#9CA3AF]'
                  }`}
                >
                  {cfg.levelRangeLabel} · x{cfg.multiplier}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 py-0.5">
        {CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`min-h-[40px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition active:scale-[0.96] cursor-pointer ${
                active
                  ? 'bg-[#2A2B35] text-[#C8F53A] border border-[#C8F53A]/40'
                  : 'bg-[#1E2029] text-[#9CA3AF] border border-white/[0.05] hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* 2-Column Games Grid */}
      <section aria-label="Barcha o'yinlar" className="grid grid-cols-2 gap-3">
        {filteredGames.map((game) => {
          const st = gameStats[game.id];
          return (
            <motion.button
              key={game.id}
              type="button"
              layout
              whileTap={{ scale: 0.96 }}
              onClick={() => onLaunchGame(game.id, false)}
              className="card-surface overflow-hidden text-left flex flex-col justify-between hover:border-white/15 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C8F53A]"
            >
              <div
                className={`h-24 w-full bg-gradient-to-br ${game.gradient} flex items-start justify-between relative overflow-hidden ${
                  gameImages[game.id] ? 'p-0' : 'p-3'
                }`}
              >
                {gameImages[game.id] ? (
                  <>
                    <img
                      src={gameImages[game.id]}
                      alt={game.title}
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1E2029]/85 via-transparent to-black/20"
                      aria-hidden="true"
                    />
                  </>
                ) : (
                  <Emoji symbol={game.emoji} className="text-4xl self-center mx-auto" />
                )}
                {game.tag && (
                  <span
                    className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[#14151C]/70 backdrop-blur-md text-[10px] font-extrabold ${
                      game.tag === 'YANGI' ? 'text-[#C8F53A]' : 'text-[#FB923C]'
                    }`}
                  >
                    {game.tag === 'Mashhur' ? '🔥 Mashhur' : 'YANGI'}
                  </span>
                )}
              </div>

              <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-white leading-snug">
                    {game.title}
                  </h3>
                  <p className="text-[11px] text-[#9CA3AF] mt-1 line-clamp-2 leading-relaxed">
                    {game.shortDesc}
                  </p>
                </div>

                <div className="pt-2 border-t border-white/[0.05] flex items-center justify-between text-[10px] font-bold">
                  <span className="text-[#C8F53A] font-mono-nums">{game.xpRange}</span>
                  <span className="text-[#9CA3AF] font-mono-nums">
                    {st.highScore > 0 ? `Rekord: ${st.highScore}` : 'O‘ynalmagan'}
                  </span>
                </div>
              </div>
            </motion.button>
          );
        })}
      </section>

      {/* Recent Results */}
      <section className="space-y-2.5" aria-label="So'nggi natijalar">
        <h2 className="text-base font-bold text-white px-0.5">So‘nggi natijalar</h2>
        {history.length === 0 ? (
          <div className="card-surface p-4 text-xs text-[#9CA3AF] text-center">
            Hali o‘yin natijalari yo‘q. Yuqoridagi o‘yinlardan birini sinab ko‘ring!
          </div>
        ) : (
          <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {history.slice(0, 12).map((h) => {
              const g = gamesRegistry.find((item) => item.id === h.gameId);
              return (
                <div
                  key={h.id}
                  className="shrink-0 w-[164px] card-surface p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <Emoji symbol={g?.emoji || '🎮'} className="text-lg" />
                    <span
                      className={`text-[10px] font-extrabold ${
                        h.won ? 'text-[#C8F53A]' : 'text-rose-400'
                      }`}
                    >
                      {h.won ? "G'alaba" : 'Mag‘lubiyat'}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-white truncate">
                    {g?.title || h.gameId}
                  </div>
                  <div className="text-[11px] font-mono-nums text-[#9CA3AF]">
                    {h.score} ball · {h.accuracy}% · +{h.xp} XP
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Achievements Grid */}
      <section className="card-surface p-5 space-y-3" aria-label="Yutuqlar">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <span>Yutuqlar</span>
          <Emoji symbol="🏆" className="text-lg" />
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`rounded-2xl p-3 border space-y-1 ${
                ach.unlocked
                  ? 'bg-[#14151C] border-[#C8F53A]/30'
                  : 'bg-[#14151C]/60 border-white/[0.04] opacity-50 grayscale'
              }`}
            >
              <div className="flex items-center justify-between">
                <Emoji symbol={ach.emoji} className="text-2xl" />
                {!ach.unlocked && <Lock className="w-3.5 h-3.5 text-[#9CA3AF]" />}
              </div>
              <div className="text-xs font-bold text-white">{ach.title}</div>
              <p className="text-[10px] text-[#9CA3AF] leading-snug">{ach.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
