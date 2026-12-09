import React from 'react';
import { motion } from 'motion/react';
import { Play } from 'lucide-react';
import type { LessonItem } from '../../types';
import { Emoji } from '../Emoji';

interface ContinueCardProps {
  lesson: LessonItem;
  onResume: () => void;
}

export const ContinueCard: React.FC<ContinueCardProps> = ({ lesson, onResume }) => {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: 0.2 }}
      className="card-surface p-5 space-y-3"
      aria-label="Davom etish"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <span>Davom etish</span>
          <Emoji symbol="▶️" className="text-base" />
        </h3>
        <span className="text-xs font-semibold text-[#9CA3AF]">
          {lesson.level} · {lesson.durationMin} daq
        </span>
      </div>

      <div className="flex items-center gap-3.5 bg-[#14151C] p-3.5 rounded-2xl border border-white/[0.04]">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#38BDF8]/25 to-[#8B5CF6]/20 flex items-center justify-center shrink-0 border border-white/[0.06]">
          <Emoji symbol={lesson.emoji} className="text-3xl" />
        </div>

        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-bold text-white truncate">{lesson.title}</h4>
          <p className="text-xs text-[#9CA3AF] truncate mt-0.5">{lesson.subtitle}</p>
          <div className="flex items-center gap-2 mt-2">
            <div className="flex-1 h-2 rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#C8F53A] transition-all duration-500"
                style={{ width: `${lesson.progress}%` }}
              />
            </div>
            <span className="text-[11px] font-bold font-mono-nums text-[#C8F53A]">
              {lesson.progress}%
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onResume}
          aria-label={`${lesson.title} darsini davom ettirish`}
          className="w-12 h-12 rounded-2xl bg-[#C8F53A] text-[#14151C] flex items-center justify-center shrink-0 hover:brightness-105 active:scale-[0.94] transition cursor-pointer shadow-[0_6px_16px_rgba(200,245,58,0.2)]"
        >
          <Play className="w-5 h-5 fill-current ml-0.5" strokeWidth={2} />
        </button>
      </div>
    </motion.section>
  );
};
