import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { getTashkentWeekInfo } from '../../lib/winter';
import { useLingoStore } from '../../store/useLingoStore';
import type { LeaderboardEntry } from '../../types';
import { Avatar } from '../Avatar';
import { BottomSheet } from '../BottomSheet';
import { Emoji } from '../Emoji';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  serverRank?: number;
  serverXpGap?: number;
}

type LeaderboardTab = 'weekly' | 'all-time' | 'friends';

const MEDALS = ['🥇', '🥈', '🥉'];

function RankDeltaBadge({ change }: { change?: number }) {
  if (!change) return null;
  if (change > 0) {
    return (
      <span className="text-[10px] font-extrabold text-[#C8F53A] font-mono-nums">
        ▲{change}
      </span>
    );
  }
  return (
    <span className="text-[10px] font-extrabold text-rose-400 font-mono-nums">
      ▼{Math.abs(change)}
    </span>
  );
}

export const Leaderboard: React.FC<LeaderboardProps> = ({
  entries,
  serverRank,
  serverXpGap,
}) => {
  const [showAll, setShowAll] = useState(false);
  const [tab, setTab] = useState<LeaderboardTab>('weekly');
  const [visibleLimit, setVisibleLimit] = useState(20);
  const [remoteEntries, setRemoteEntries] = useState<LeaderboardEntry[] | null>(null);
  const [weekCountdown, setWeekCountdown] = useState(
    () => getTashkentWeekInfo().countdownFormatted
  );

  const token = useLingoStore((s) => s.serverMeta.token);

  useEffect(() => {
    const id = window.setInterval(() => {
      setWeekCountdown(getTashkentWeekInfo().countdownFormatted);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!showAll || !token) return;
    let active = true;
    const endpoint =
      tab === 'weekly'
        ? `/api/leaderboard/weekly?limit=${visibleLimit}`
        : tab === 'all-time'
        ? `/api/leaderboard/all-time?limit=${visibleLimit}`
        : `/api/leaderboard/friends?limit=${visibleLimit}`;

    fetch(endpoint, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.entries)) {
          setRemoteEntries(data.entries);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [showAll, tab, token, visibleLimit]);

  const sorted = [...entries].sort((a, b) => b.weeklyXp - a.weeklyXp);
  const top3 = sorted.slice(0, 3);
  const userIndex = sorted.findIndex((e) => e.isUser);
  const userEntry = userIndex >= 0 ? sorted[userIndex] : null;
  const userRank = serverRank ?? userEntry?.rank ?? userIndex + 1;
  const aboveEntry = userIndex > 0 ? sorted[userIndex - 1] : null;
  const xpGap =
    serverXpGap !== undefined
      ? serverXpGap
      : aboveEntry && userEntry
      ? Math.max(1, aboveEntry.weeklyXp - userEntry.weeklyXp)
      : 0;

  const modalEntries = remoteEntries && showAll ? remoteEntries : sorted.slice(0, visibleLimit);

  return (
    <>
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.26 }}
        className="card-surface p-5 space-y-3.5"
        aria-label="Haftalik reyting"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <span>Haftalik reyting</span>
              <Emoji symbol="🏆" className="text-lg" />
            </h3>
            <p className="text-[11px] text-[#9CA3AF] font-mono-nums mt-0.5">
              Hafta tugashigacha: {weekCountdown}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRemoteEntries(null);
              setShowAll(true);
            }}
            className="text-xs font-semibold text-[#C8F53A] hover:underline min-h-[36px] px-1 cursor-pointer"
          >
            Hammasini ko‘rish
          </button>
        </div>

        <div className="space-y-2">
          {top3.map((item, idx) => (
            <div
              key={item.id}
              className={`flex items-center justify-between gap-3 p-3 rounded-2xl border ${
                item.isUser
                  ? 'bg-[#C8F53A]/12 border-[#C8F53A]/40'
                  : 'bg-[#14151C] border-white/[0.04]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Emoji symbol={MEDALS[idx]} className="text-xl shrink-0" />
                <Avatar src={item.avatar} name={item.name} sizeClass="w-9 h-9" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                    <span className="truncate">
                      {item.name} {item.isUser ? '(Siz)' : ''}
                    </span>
                    <RankDeltaBadge change={item.rankChange} />
                  </div>
                  <div className="text-[11px] text-[#9CA3AF]">{item.level} daraja</div>
                </div>
              </div>
              <span className="text-sm font-extrabold font-mono-nums text-[#C8F53A] shrink-0">
                {item.weeklyXp} XP
              </span>
            </div>
          ))}

          {userEntry && userRank > 3 && (
            <div className="mt-1 p-3 rounded-2xl bg-[#C8F53A]/12 border border-[#C8F53A]/40 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 text-center text-sm font-extrabold font-mono-nums text-[#C8F53A]">
                  #{userRank}
                </span>
                <Avatar src={userEntry.avatar} name={userEntry.name} sizeClass="w-9 h-9" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                    <span className="truncate">{userEntry.name} (Siz)</span>
                    <RankDeltaBadge change={userEntry.rankChange} />
                  </div>
                  <div className="text-[11px] text-[#C8F53A]">
                    Siz {userRank}-o‘rindasiz, keyingi o‘ringacha {xpGap} XP
                  </div>
                </div>
              </div>
              <span className="text-sm font-extrabold font-mono-nums text-[#C8F53A] shrink-0">
                {userEntry.weeklyXp} XP
              </span>
            </div>
          )}

          {userEntry && userRank <= 3 && aboveEntry && (
            <p className="text-[11px] text-[#9CA3AF] pl-1">
              Siz {userRank}-o‘rindasiz · keyingi o‘ringacha{' '}
              <span className="text-[#C8F53A] font-bold">{xpGap} XP</span> qoldi
            </p>
          )}
        </div>
      </motion.section>

      <BottomSheet
        open={showAll}
        onClose={() => setShowAll(false)}
        title="Reyting jadvali 🏆"
        subtitle={`Hafta tugashigacha: ${weekCountdown}`}
      >
        <div className="space-y-3">
          {/* Tabs: Haftalik / Umumiy / Do'stlar */}
          <div className="grid grid-cols-3 gap-1.5 bg-[#14151C] p-1 rounded-2xl border border-white/[0.05]">
            {[
              { id: 'weekly' as const, label: 'Haftalik' },
              { id: 'all-time' as const, label: 'Umumiy' },
              { id: 'friends' as const, label: "Do'stlar" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[38px] rounded-xl text-xs font-bold transition cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#2A2B35] text-[#C8F53A]'
                    : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {modalEntries.length === 0 ? (
              <div className="text-center py-8 text-xs text-[#9CA3AF]">
                {tab === 'friends'
                  ? "Hali taklif qilingan do'stlar yo'q. Do'stlarni taklif qilib 50 💎 oling!"
                  : 'Hozircha reyting ma’lumotlari topilmadi'}
              </div>
            ) : (
              modalEntries.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border ${
                    entry.isUser
                      ? 'bg-[#C8F53A]/12 border-[#C8F53A]/45'
                      : 'bg-[#14151C] border-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-7 text-center shrink-0">
                      {idx < 3 ? (
                        <Emoji symbol={MEDALS[idx]} className="text-xl" />
                      ) : (
                        <span className="text-sm font-bold font-mono-nums text-[#9CA3AF]">
                          #{entry.rank ?? idx + 1}
                        </span>
                      )}
                    </div>
                    <Avatar src={entry.avatar} name={entry.name} sizeClass="w-10 h-10" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                        <span className="truncate">
                          {entry.name} {entry.isUser ? '(Siz)' : ''}
                        </span>
                        <RankDeltaBadge change={entry.rankChange} />
                      </div>
                      <div className="text-xs text-[#9CA3AF]">{entry.level} daraja</div>
                    </div>
                  </div>
                  <span className="text-sm font-extrabold font-mono-nums text-[#C8F53A] shrink-0">
                    {tab === 'all-time' ? entry.totalXp ?? entry.weeklyXp : entry.weeklyXp} XP
                  </span>
                </div>
              ))
            )}
          </div>

          {sorted.length > visibleLimit && (
            <button
              type="button"
              onClick={() => setVisibleLimit((v) => v + 20)}
              className="w-full min-h-[42px] rounded-2xl bg-[#2A2B35] text-white text-xs font-bold cursor-pointer"
            >
              Yana ko‘rsatish
            </button>
          )}
        </div>
      </BottomSheet>
    </>
  );
};
