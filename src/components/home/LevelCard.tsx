import React from 'react';
import { motion } from 'motion/react';
import { Check, Lock } from 'lucide-react';
import { calculateLevel, LEVEL_THRESHOLDS } from '../../lib/logic';

interface LevelCardProps {
  xp: number;
}

export const LevelCard: React.FC<LevelCardProps> = ({ xp }) => {
  const info = calculateLevel(xp);

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: 0.18 }}
      className="card-surface p-5 space-y-4"
      aria-label="Daraja jarayoni"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-xs text-[#9CA3AF]">Sizning darajangiz</span>
          <h3 className="text-lg font-extrabold text-white mt-0.5">
            {info.level} — {info.title}
          </h3>
        </div>
        <span className="text-xs font-bold font-mono-nums text-[#C8F53A]">
          {info.nextLevel ? `${info.nextLevel} gacha ${info.xpToNext} XP qoldi` : 'Maksimal daraja!'}
        </span>
      </div>

      <div className="h-2.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#A3E635] to-[#C8F53A]"
          initial={{ width: 0 }}
          animate={{ width: `${info.progressPct}%` }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      </div>

      <div className="grid grid-cols-6 gap-1.5">
        {LEVEL_THRESHOLDS.map((t) => {
          const isCompleted = info.completedLevels.includes(t.level);
          const isCurrent = info.level === t.level;

          return (
            <div
              key={t.level}
              className={`h-10 rounded-xl flex items-center justify-center gap-1 text-xs font-bold transition ${
                isCompleted
                  ? 'bg-[#C8F53A]/15 text-[#C8F53A] border border-[#C8F53A]/35'
                  : isCurrent
                  ? 'bg-[#C8F53A] text-[#14151C] ring-2 ring-[#C8F53A]/40'
                  : 'bg-[#14151C] text-[#9CA3AF]/50 border border-white/[0.04]'
              }`}
              aria-label={`${t.level} ${
                isCompleted ? 'tugatilgan' : isCurrent ? 'joriy' : 'qulflangan'
              }`}
            >
              <span>{t.level}</span>
              {isCompleted && <Check className="w-3 h-3" strokeWidth={2.5} />}
              {!isCompleted && !isCurrent && <Lock className="w-2.5 h-2.5 opacity-60" strokeWidth={2} />}
            </div>
          );
        })}
      </div>
    </motion.section>
  );
};
