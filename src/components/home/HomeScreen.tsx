import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useLingoStore } from '../../store/useLingoStore';
import { Header } from '../Header';
import { WinterBanner } from '../winter/WinterBanner';
import { AchievementsStrip } from './AchievementsStrip';
import { ChallengeList } from './ChallengeList';
import { ContinueCard } from './ContinueCard';
import { DailyGoalCard } from './DailyGoalCard';
import { GameStatsCard } from './GameStatsCard';
import { Leaderboard } from './Leaderboard';
import { LevelCard } from './LevelCard';
import { NotificationsSheet } from './NotificationsSheet';
import { StatCard, type StatMetricKey } from './StatCard';
import { StatDetailSheet } from './StatDetailSheet';
import { StreakCalendarSheet } from './StreakCalendarSheet';
import { WeeklyChart } from './WeeklyChart';
import { WordOfTheDay } from './WordOfTheDay';

interface HomeScreenProps {
  onGoToGames: () => void;
  onGoToXotira?: () => void;
  onGoToLesson: (lessonId: string) => void;
  onOpenProfile: () => void;
  skipSkeleton?: boolean;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onGoToGames,
  onGoToXotira,
  onGoToLesson,
  onOpenProfile,
  skipSkeleton = false,
}) => {
  const [loading, setLoading] = useState(!skipSkeleton);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState<StatMetricKey | null>(null);
  const [streakOpen, setStreakOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const user = useLingoStore((s) => s.user);
  const stats = useLingoStore((s) => s.stats);
  const gameStats = useLingoStore((s) => s.gameStats);
  const weeklyActivity = useLingoStore((s) => s.weeklyActivity);
  const lessons = useLingoStore((s) => s.lessons);
  const activeLessonId = useLingoStore((s) => s.activeLessonId);
  const dailyChallenges = useLingoStore((s) => s.dailyChallenges);
  const bookmarkedWords = useLingoStore((s) => s.bookmarkedWords);
  const leaderboard = useLingoStore((s) => s.leaderboard);
  const achievements = useLingoStore((s) => s.achievements);
  const notifications = useLingoStore((s) => s.notifications);
  const metricHistory = useLingoStore((s) => s.metricHistory);
  const activeDates = useLingoStore((s) => s.activeDates);
  const winterMode = useLingoStore((s) => s.winterMode);
  const serverMeta = useLingoStore((s) => s.serverMeta);
  const memoryStats = useLingoStore((s) => s.memoryStats);

  const claimChallenge = useLingoStore((s) => s.claimChallenge);
  const toggleBookmarkWord = useLingoStore((s) => s.toggleBookmarkWord);
  const markNotificationsRead = useLingoStore((s) => s.markNotificationsRead);
  const setLeaderboardLive = useLingoStore((s) => s.setLeaderboardLive);

  useEffect(() => {
    if (skipSkeleton) return;
    const t = setTimeout(() => setLoading(false), 550);
    return () => clearTimeout(t);
  }, [skipSkeleton]);

  const activeLesson =
    lessons.find((l) => l.id === activeLessonId) || lessons[0];

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      if (serverMeta.token) {
        const res = await fetch('/api/leaderboard/weekly?limit=50', {
          headers: { Authorization: `Bearer ${serverMeta.token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.entries)) {
            setLeaderboardLive(data.entries, data.userRank, data.xpToNextRank);
          }
        }
      }
    } catch {
      // keep cached view
    } finally {
      setTimeout(() => setRefreshing(false), 350);
    }
  };

  const metricCurrentValue =
    selectedMetric === 'xp'
      ? stats.totalXp
      : selectedMetric === 'words'
      ? stats.wordsMastered
      : selectedMetric === 'lessons'
      ? stats.lessonsCompleted
      : stats.accuracy;

  return (
    <div className="space-y-5 pb-[118px]">
      <Header
        name={user.name}
        avatar={user.avatar}
        streak={user.streak}
        unreadCount={unreadCount}
        onOpenStreak={() => setStreakOpen(true)}
        onOpenNotifications={() => setNotifOpen(true)}
        onOpenProfile={onOpenProfile}
      />

      {loading ? (
        <div className="space-y-4" aria-label="Yuklanmoqda">
          <div className="h-[164px] rounded-[24px] skeleton-shimmer" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-[126px] rounded-[24px] skeleton-shimmer" />
            <div className="h-[126px] rounded-[24px] skeleton-shimmer" />
            <div className="h-[126px] rounded-[24px] skeleton-shimmer" />
            <div className="h-[126px] rounded-[24px] skeleton-shimmer" />
          </div>
          <div className="h-[140px] rounded-[24px] skeleton-shimmer" />
          <div className="h-[220px] rounded-[24px] skeleton-shimmer" />
        </div>
      ) : (
        <>
          <div className="flex items-center justify-start min-h-[40px] -mt-2">
            <button
              type="button"
              onClick={handleRefresh}
              aria-label="Ma'lumotlarni yangilash"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#9CA3AF] hover:text-white min-h-[36px] px-2 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin text-[#C8F53A]' : ''}`} />
              <span>{refreshing ? 'Yangilanmoqda...' : 'Yangilash'}</span>
            </button>
          </div>

          {winterMode && (
            <WinterBanner winterBonusPct={serverMeta.winterBonusPct} />
          )}

          <DailyGoalCard
            todayMinutes={user.todayMinutes}
            goalMinutes={user.dailyGoalMinutes}
            onContinue={() => onGoToLesson(activeLesson.id)}
          />

          <section aria-label="Asosiy statistika" className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-base font-bold text-white">Asosiy statistika</h2>
              {winterMode && (
                <span className="text-[11px] font-bold text-sky-300">
                  ❄️ +{serverMeta.winterBonusPct}% qishki bonus
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <StatCard
                metricKey="xp"
                emoji="⚡"
                label="XP ballar"
                value={stats.totalXp}
                trendPct={12}
                accentColor="#C8F53A"
                chipBg="rgba(200, 245, 58, 0.14)"
                delay={0.04}
                onClick={() => setSelectedMetric('xp')}
              />
              <StatCard
                metricKey="words"
                emoji="📚"
                label="O‘zlashtirilgan so‘zlar"
                value={stats.wordsMastered}
                trendPct={9}
                accentColor="#8B5CF6"
                chipBg="rgba(139, 92, 246, 0.16)"
                delay={0.08}
                onClick={() => setSelectedMetric('words')}
              />
              <StatCard
                metricKey="lessons"
                emoji="✅"
                label="Tugatilgan darslar"
                value={stats.lessonsCompleted}
                trendPct={15}
                accentColor="#38BDF8"
                chipBg="rgba(56, 189, 248, 0.15)"
                delay={0.12}
                onClick={() => setSelectedMetric('lessons')}
              />
              <StatCard
                metricKey="accuracy"
                emoji="🎯"
                label="Aniqlik"
                value={stats.accuracy}
                suffix="%"
                trendPct={4}
                accentColor="#FB923C"
                chipBg="rgba(251, 146, 60, 0.16)"
                delay={0.16}
                onClick={() => setSelectedMetric('accuracy')}
              />
            </div>
          </section>

          <GameStatsCard
            gamesPlayed={stats.gamesPlayed}
            gamesWon={stats.gamesWon}
            gameStats={gameStats}
            onGoToGames={onGoToGames}
          />

          {/* Xotira Portali Statistika Bo'limi */}
          <section className="card-surface p-5 space-y-3" aria-label="Xotira statistikasi">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">Xotira ko‘rsatkichi 🧠</h2>
                <p className="text-xs text-[#9CA3AF] mt-0.5">
                  Kunlik seriya: <strong className="text-white font-mono-nums">{memoryStats.streak} kun</strong> · {memoryStats.totalPlayed} mashq
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-extrabold font-mono-nums text-white">
                  {memoryStats.memoryScore}
                </div>
                <div className="text-[10px] text-[#9CA3AF] font-mono-nums">/ 1000 ball</div>
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{ width: `${Math.min(100, Math.round(memoryStats.memoryScore / 10))}%` }}
              />
            </div>
            {onGoToXotira && (
              <button
                type="button"
                onClick={onGoToXotira}
                className="w-full min-h-[44px] rounded-2xl bg-[#14151C] border border-white/10 text-xs font-bold text-white hover:border-white/30 transition cursor-pointer"
              >
                Xotira portalini ochish →
              </button>
            )}
          </section>

          <WeeklyChart weeklyActivity={weeklyActivity} />

          <LevelCard xp={user.xp} />

          <ContinueCard
            lesson={activeLesson}
            onResume={() => onGoToLesson(activeLesson.id)}
          />

          <ChallengeList challenges={dailyChallenges} onClaim={claimChallenge} />

          <WordOfTheDay
            bookmarkedWords={bookmarkedWords}
            onToggleBookmark={toggleBookmarkWord}
          />

          <Leaderboard
            entries={leaderboard}
            serverRank={serverMeta.connected ? serverMeta.userRank : undefined}
            serverXpGap={serverMeta.connected ? serverMeta.xpToNextRank : undefined}
          />

          <AchievementsStrip achievements={achievements} />
        </>
      )}

      <StatDetailSheet
        metric={selectedMetric}
        onClose={() => setSelectedMetric(null)}
        data={metricHistory}
        currentValue={metricCurrentValue}
      />

      <StreakCalendarSheet
        open={streakOpen}
        onClose={() => setStreakOpen(false)}
        streak={user.streak}
        bestStreak={stats.bestStreak}
        activeDates={activeDates}
      />

      <NotificationsSheet
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        onMarkAllRead={markNotificationsRead}
      />
    </div>
  );
};
