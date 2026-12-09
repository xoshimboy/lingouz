import React from 'react';
import { motion } from 'motion/react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { CountUp } from '../CountUp';
import { Emoji } from '../Emoji';

export type StatMetricKey = 'xp' | 'words' | 'lessons' | 'accuracy';

interface StatCardProps {
  metricKey: StatMetricKey;
  emoji: string;
  label: string;
  value: number;
  suffix?: string;
  trendPct: number;
  accentColor: string;
  chipBg: string;
  delay?: number;
  onClick: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  emoji,
  label,
  value,
  suffix = '',
  trendPct,
  accentColor,
  chipBg,
  delay = 0,
  onClick,
}) => {
  const isPositive = trendPct >= 0;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, delay, ease: 'easeOut' }}
      className="card-surface p-4 text-left flex flex-col justify-between min-h-[126px] hover:border-white/[0.12] active:scale-[0.96] transition cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C8F53A]"
      aria-label={`${label}: ${value}${suffix}. Batafsil grafikni ko‘rish`}
    >
      <div className="flex items-center justify-between gap-2 w-full">
        <div
          className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: chipBg }}
        >
          <Emoji symbol={emoji} className="text-xl" />
        </div>

        <span
          className={`inline-flex items-center gap-0.5 text-[11px] font-bold tabular-nums ${
            isPositive ? 'text-[#C8F53A]' : 'text-rose-400'
          }`}
        >
          {isPositive ? (
            <TrendingUp className="w-3.5 h-3.5" strokeWidth={2.2} />
          ) : (
            <TrendingDown className="w-3.5 h-3.5" strokeWidth={2.2} />
          )}
          {isPositive ? '+' : ''}
          {trendPct}%
        </span>
      </div>

      <div className="mt-3">
        <div
          className="text-2xl font-extrabold font-mono-nums leading-none"
          style={{ color: accentColor }}
        >
          <CountUp value={value} suffix={suffix} />
        </div>
        <div className="text-xs font-medium text-[#9CA3AF] mt-1.5 leading-snug">
          {label}
        </div>
      </div>
    </motion.button>
  );
};
