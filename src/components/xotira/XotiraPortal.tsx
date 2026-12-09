import React, { useEffect, useState } from 'react';
import { Play, TrendingUp } from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts';
import { Emoji } from '../Emoji';
import { fetchMemoryOverview } from '../../lib/apiClient';
import { getMemoryDifficultyLabel } from '../../lib/memoryLogic';
import { useLingoStore } from '../../store/useLingoStore';
import type { MemoryDifficulty, MemoryGameId, MemoryGameMeta } from '../../types/memory';
import { isBrowserTtsSupported } from './games/AuditoryMemoryGame';
import { MemoryGameShell } from './MemoryGameShell';
import { MEMORY_GAME_COMPONENTS } from './memoryGamesRegistry';
import { MemoryLessonsSection } from './MemoryLessonsSection';

const DIFFICULTIES: MemoryDifficulty[] = ['easy', 'medium', 'hard'];

export const XotiraPortal: React.FC<{ onGameActiveChange?: (active: boolean) => void }> = ({
  onGameActiveChange,
}) => {
  const token = useLingoStore((s) => s.serverMeta.token);
  const memoryGames = useLingoStore((s) => s.memoryGames);
  const memoryLessons = useLingoStore((s) => s.memoryLessons);
  const memoryStats = useLingoStore((s) => s.memoryStats);
  const memoryResults = useLingoStore((s) => s.memoryResults);

  const [difficulty, setDifficulty] = useState<MemoryDifficulty>('medium');
  const [runningGame, setRunningGame] = useState<MemoryGameMeta | null>(null);
  const ttsSupported = isBrowserTtsSupported();

  useEffect(() => {
    void fetchMemoryOverview(token);
  }, [token]);

  useEffect(() => {
    onGameActiveChange?.(Boolean(runningGame));
    return () => {
      onGameActiveChange?.(false);
    };
  }, [onGameActiveChange, runningGame]);

  const playableGames = memoryGames.filter((g) => {
    if (!g.active) return false;
    if (g.id === 'auditory-memory' && !ttsSupported) return false;
    return true;
  });

  const handleLaunchGame = (gameId: MemoryGameId) => {
    const found = memoryGames.find((g) => g.id === gameId);
    if (!found || !found.active) return;
    if (found.id === 'auditory-memory' && !ttsSupported) return;
    setRunningGame(found);
  };

  if (runningGame) {
    const GameComp = MEMORY_GAME_COMPONENTS[runningGame.id];
    const effectiveDifficulty =
      difficulty || memoryStats.adaptiveDifficulty[runningGame.id] || 'medium';
    return (
      <MemoryGameShell
        game={runningGame}
        difficulty={effectiveDifficulty}
        Component={GameComp}
        onExit={() => {
          setRunningGame(null);
          void fetchMemoryOverview(token);
        }}
      />
    );
  }

  return (
    <div className="ios-glass-canvas -mx-4 px-4 pt-3 pb-[118px] min-h-screen space-y-5">
      {/* Header & Memory Index Hero */}
      <header className="sticky top-0 z-30 -mx-4 px-4 py-3 bg-black/75 backdrop-blur-2xl border-b border-white/10 flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
          <span>Xotira</span>
          <Emoji symbol="🧠" fontOnly className="text-xl" />
        </h1>
        <div className="flex items-center gap-2 text-xs font-bold font-mono-nums">
          <span className="px-3 py-1.5 rounded-full ios-glass-subtle text-white inline-flex items-center gap-1.5">
            <Emoji symbol="🔥" fontOnly />
            <span>{memoryStats.streak} kun</span>
          </span>
        </div>
      </header>

      {/* Memory Index 0-1000 Card */}
      <section className="ios-glass-card rounded-3xl p-5 space-y-4" aria-label="Xotira ko'rsatkichi">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-white/65">Xotira ko‘rsatkichi</span>
            <div className="flex items-baseline gap-2.5">
              <span className="text-4xl sm:text-5xl font-extrabold font-mono-nums text-white tracking-tight">
                {memoryStats.memoryScore}
              </span>
              <span className="text-xs font-mono-nums text-white/50">/ 1000</span>
            </div>
          </div>
          <div className="ios-glass-subtle rounded-2xl px-3 py-2 text-right">
            <div className="text-[11px] text-white/60">Haftalik o‘sish</div>
            <div className="text-sm font-extrabold font-mono-nums text-white inline-flex items-center gap-1 mt-0.5">
              <TrendingUp className="w-3.5 h-3.5" strokeWidth={2} />
              <span>
                {memoryStats.weeklyGrowthPct >= 0 ? `+${memoryStats.weeklyGrowthPct}%` : `${memoryStats.weeklyGrowthPct}%`}
              </span>
            </div>
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-white transition-all duration-500"
            style={{ width: `${Math.min(100, Math.round(memoryStats.memoryScore / 10))}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-white/70">
          <span>
            Jami mashqlar: <strong className="text-white font-mono-nums">{memoryStats.totalPlayed}</strong>
          </span>
          <span>
            G‘alabalar: <strong className="text-white font-mono-nums">{memoryStats.totalWon}</strong>
          </span>
          <span>
            Eng yaxshi seriya: <strong className="text-white font-mono-nums">{memoryStats.bestStreak}</strong>
          </span>
        </div>
      </section>

      {/* Kunlik mashq rejasi 📅 */}
      <section className="ios-glass-card rounded-3xl p-5 space-y-3" aria-label="Kunlik mashq rejasi">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <span>Kunlik mashq rejasi</span>
            <Emoji symbol="📅" fontOnly />
          </h2>
          {memoryStats.dailyGoalDone ? (
            <span className="text-xs font-bold text-white inline-flex items-center gap-1">
              <span>Kunlik maqsad</span>
              <Emoji symbol="✅" fontOnly />
            </span>
          ) : (
            <span className="text-xs text-white/60 font-mono-nums">
              {memoryStats.dailyPlan.filter((i) => i.completed).length}/{memoryStats.dailyPlan.length}
            </span>
          )}
        </div>

        <div className="space-y-2">
          {memoryStats.dailyPlan.map((item) => {
            const unavailableTts = item.gameId === 'auditory-memory' && !ttsSupported;
            return (
              <button
                key={item.gameId}
                type="button"
                disabled={unavailableTts}
                onClick={() => handleLaunchGame(item.gameId)}
                className={`w-full min-h-[56px] rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 transition cursor-pointer disabled:opacity-45 ${
                  item.completed
                    ? 'bg-white/15 border border-white/40'
                    : 'ios-glass-subtle hover:border-white/35'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 text-left">
                  <span className="text-2xl shrink-0">
                    <Emoji symbol={item.emoji} fontOnly />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">{item.title}</div>
                    <div className="text-[11px] text-white/60">{item.memoryTypeLabel}</div>
                  </div>
                </div>
                {item.completed ? (
                  <span className="text-sm shrink-0">
                    <Emoji symbol="✅" fontOnly />
                  </span>
                ) : (
                  <span className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center shrink-0">
                    <Play className="w-4 h-4 fill-current" strokeWidth={2} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Difficulty Selector */}
      <section className="space-y-2" aria-label="Qiyinlik darajasi">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-xs font-semibold text-white/70">Qiyinlik darajasi</span>
          <span className="text-[11px] text-white/55">Moslashuvchan tizim faol</span>
        </div>
        <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl ios-glass-card">
          {DIFFICULTIES.map((diff) => {
            const active = difficulty === diff;
            return (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficulty(diff)}
                className={`min-h-[44px] rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  active
                    ? 'bg-white text-black shadow-[0_4px_14px_rgba(255,255,255,0.25)]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                {getMemoryDifficultyLabel(diff)}
              </button>
            );
          })}
        </div>
      </section>

      {/* 2-Column Games Grid */}
      <section className="space-y-3" aria-label="Xotira o'yinlari">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-base font-extrabold text-white">Xotira o‘yinlari</h2>
          <span className="text-xs font-mono-nums text-white/55">{playableGames.length} ta o‘yin</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {playableGames.map((game) => {
            const rec = memoryStats.personalRecords[game.id];
            const adaptive = memoryStats.adaptiveDifficulty[game.id] || 'medium';
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => handleLaunchGame(game.id)}
                className="ios-glass-card rounded-3xl overflow-hidden text-left flex flex-col justify-between hover:border-white/35 active:scale-[0.98] transition cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
              >
                <div className="h-24 w-full bg-white/[0.04] border-b border-white/10 flex items-center justify-center relative overflow-hidden">
                  {game.coverImageUrl ? (
                    <img
                      src={game.coverImageUrl}
                      alt={game.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-4xl">
                      <Emoji symbol={game.emoji} fontOnly />
                    </span>
                  )}
                </div>

                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-sm font-extrabold text-white leading-snug">
                      {game.title}
                    </div>
                    <p className="text-[11px] text-white/60 mt-1 line-clamp-2 leading-relaxed">
                      {game.shortDesc}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-bold font-mono-nums text-white/75">
                    <span>{getMemoryDifficultyLabel(adaptive)}</span>
                    <span>
                      {rec?.highScore > 0 ? `Rekord: ${rec.highScore}` : game.memoryTypeLabel}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {!ttsSupported && (
          <div className="ios-glass-subtle rounded-2xl p-3.5 text-xs text-white/70 flex items-center gap-2">
            <Emoji symbol="🎧" fontOnly className="text-base shrink-0" />
            <span>
              Eshitish xotirasi o‘yini ushbu brauzerda ovozli o‘qish (TTS) mavjud emasligi sababli yashirildi.
            </span>
          </div>
        )}
      </section>

      {/* Memory Types Radar Chart */}
      <section className="ios-glass-card rounded-3xl p-5 space-y-3" aria-label="Xotira turlari statistikasi">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white">Xotira turlari</h2>
          <span className="text-xs text-white/60">5 yo‘nalish</span>
        </div>

        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={memoryStats.typeBreakdown} outerRadius="72%">
              <PolarGrid stroke="rgba(255,255,255,0.16)" />
              <PolarAngleAxis
                dataKey="label"
                tick={{ fill: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: 600 }}
              />
              <Radar
                dataKey="score"
                stroke="#ffffff"
                strokeWidth={2}
                fill="#ffffff"
                fillOpacity={0.22}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="flex flex-wrap justify-center gap-2 text-center pt-1">
          {memoryStats.typeBreakdown.map((tb) => (
            <div key={tb.type} className="ios-glass-subtle rounded-xl p-2 min-w-[92px] flex-1">
              <div className="text-[11px] text-white/70 whitespace-nowrap">{tb.label}</div>
              <div className="text-xs font-extrabold font-mono-nums text-white mt-0.5">
                {tb.score}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Memory Techniques Lessons */}
      <MemoryLessonsSection
        lessons={memoryLessons}
        completedLessonIds={memoryStats.completedLessonIds}
        lessonScores={memoryStats.lessonScores}
      />

      {/* Recent Results & Achievements 🏆 */}
      <section className="space-y-3" aria-label="So'nggi natijalar va yutuqlar">
        <h2 className="text-base font-extrabold text-white flex items-center gap-2 px-0.5">
          <span>So‘nggi natijalar va yutuqlar</span>
          <Emoji symbol="🏆" fontOnly />
        </h2>

        {memoryResults.length > 0 ? (
          <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {memoryResults.slice(0, 10).map((res) => {
              const g = memoryGames.find((m) => m.id === res.gameId);
              return (
                <div key={res.id} className="shrink-0 w-[166px] ios-glass-card rounded-2xl p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Emoji symbol={g?.emoji || '🧠'} fontOnly className="text-lg" />
                    <span className="text-[10px] font-extrabold text-white/80">
                      {res.won ? 'G‘alaba ✅' : 'Mashq'}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-white truncate">
                    {g?.title || res.gameId}
                  </div>
                  <div className="text-[11px] font-mono-nums text-white/65">
                    {res.score} ball · {res.accuracy}%
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="ios-glass-subtle rounded-2xl p-4 text-xs text-white/65 text-center">
            Hali xotira o‘yinlari natijalari yo‘q. Yuqoridagi o‘yinlardan birini boshlang!
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          {memoryStats.achievements.map((ach) => (
            <div
              key={ach.id}
              className={`rounded-2xl p-3.5 space-y-1 transition ${
                ach.unlocked
                  ? 'ios-glass-card border-white/35'
                  : 'ios-glass-subtle opacity-45 grayscale'
              }`}
            >
              <div className="flex items-center justify-between">
                <Emoji symbol={ach.emoji} fontOnly className="text-2xl" />
                <span className="text-[10px] font-bold text-white/75">
                  {ach.unlocked ? 'Ochilgan' : 'Qulflangan'}
                </span>
              </div>
              <div className="text-xs font-bold text-white">{ach.title}</div>
              <p className="text-[10px] text-white/60 leading-snug">{ach.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
