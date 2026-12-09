import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Clock } from 'lucide-react';
import { formatCountdown } from '../../lib/logic';
import type { DailyChallenge } from '../../types';
import { Emoji } from '../Emoji';

interface ChallengeListProps {
  challenges: DailyChallenge[];
  onClaim: (id: string) => number;
}

export const ChallengeList: React.FC<ChallengeListProps> = ({ challenges, onClaim }) => {
  const [countdown, setCountdown] = useState('05:32:10');
  const [floatingReward, setFloatingReward] = useState<{ id: string; xp: number } | null>(null);

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      setCountdown(formatCountdown(midnight.getTime() - now.getTime()));
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleClaim = (id: string) => {
    const xp = onClaim(id);
    if (xp > 0) {
      setFloatingReward({ id, xp });
      setTimeout(() => setFloatingReward(null), 1100);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: 0.22 }}
      className="card-surface p-5 space-y-4"
      aria-label="Kunlik topshiriqlar"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <span>Kunlik topshiriqlar</span>
          <Emoji symbol="✅" className="text-base" />
        </h3>
        <div className="flex items-center gap-1 text-[11px] font-medium text-[#9CA3AF] font-mono-nums">
          <Clock className="w-3.5 h-3.5 text-[#C8F53A]" strokeWidth={2} />
          <span>{countdown}</span>
        </div>
      </div>

      <div className="space-y-3">
        {challenges.map((ch) => {
          const isComplete = ch.progress >= ch.target;
          const pct = Math.min(100, Math.round((ch.progress / Math.max(1, ch.target)) * 100));

          return (
            <div
              key={ch.id}
              className="relative bg-[#14151C] rounded-2xl p-3.5 border border-white/[0.04] flex items-center gap-3"
            >
              <div
                className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  ch.claimed
                    ? 'bg-[#C8F53A] text-[#14151C]'
                    : isComplete
                    ? 'bg-[#C8F53A]/20 text-[#C8F53A] border border-[#C8F53A]/50'
                    : 'bg-white/[0.06] text-transparent border border-white/10'
                }`}
              >
                <Check className="w-4 h-4" strokeWidth={3} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`text-sm font-semibold truncate ${
                      ch.claimed ? 'text-[#9CA3AF] line-through' : 'text-white'
                    }`}
                  >
                    {ch.title}
                  </p>
                  <span className="text-[11px] font-bold text-[#C8F53A] font-mono-nums shrink-0">
                    +{ch.xpReward} XP
                  </span>
                </div>

                <div className="flex items-center gap-2 mt-2">
                  <div className="flex-1 h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#C8F53A] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[#9CA3AF] font-mono-nums">
                    {ch.progress}/{ch.target}
                  </span>
                </div>
              </div>

              {isComplete && !ch.claimed && (
                <button
                  type="button"
                  onClick={() => handleClaim(ch.id)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#C8F53A] text-[#14151C] font-bold text-xs shrink-0 hover:brightness-105 active:scale-[0.94] transition cursor-pointer"
                >
                  Olish
                </button>
              )}

              <AnimatePresence>
                {floatingReward?.id === ch.id && (
                  <motion.span
                    initial={{ opacity: 0, y: 8, scale: 0.85 }}
                    animate={{ opacity: 1, y: -26, scale: 1.05 }}
                    exit={{ opacity: 0, y: -40 }}
                    className="pointer-events-none absolute right-4 top-2 text-sm font-extrabold text-[#C8F53A] font-mono-nums"
                  >
                    +{floatingReward.xp} XP
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-[#9CA3AF]">
        Yangi topshiriqlargacha <span className="font-mono-nums text-white/80">{countdown}</span>
      </p>
    </motion.section>
  );
};
