import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock } from 'lucide-react';
import type { Achievement } from '../../types';
import { BottomSheet } from '../BottomSheet';
import { Emoji } from '../Emoji';

interface AchievementsStripProps {
  achievements: Achievement[];
}

export const AchievementsStrip: React.FC<AchievementsStripProps> = ({ achievements }) => {
  const [openAll, setOpenAll] = useState(false);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <>
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.28 }}
        className="card-surface p-5 space-y-3"
        aria-label="Yutuqlar"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <span>Yutuqlar</span>
            <Emoji symbol="🏅" className="text-lg" />
          </h3>
          <button
            type="button"
            onClick={() => setOpenAll(true)}
            className="text-xs font-semibold text-[#C8F53A] hover:underline min-h-[36px] px-1 cursor-pointer"
          >
            {unlockedCount}/{achievements.length} · Barchasi
          </button>
        </div>

        <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
          {achievements.map((ach) => (
            <button
              key={ach.id}
              type="button"
              onClick={() => setOpenAll(true)}
              className={`shrink-0 w-[108px] rounded-2xl p-3 border text-center flex flex-col items-center justify-center gap-2 transition active:scale-[0.96] cursor-pointer ${
                ach.unlocked
                  ? 'bg-[#14151C] border-white/[0.08]'
                  : 'bg-[#14151C]/60 border-white/[0.03] opacity-55 grayscale'
              }`}
            >
              <div className="w-11 h-11 rounded-2xl bg-[#2A2B35] flex items-center justify-center relative">
                <Emoji symbol={ach.emoji} className="text-2xl" />
                {!ach.unlocked && (
                  <Lock className="w-3 h-3 text-[#9CA3AF] absolute -bottom-1 -right-1" />
                )}
              </div>
              <span className="text-[11px] font-bold text-white leading-tight line-clamp-2">
                {ach.title}
              </span>
            </button>
          ))}
        </div>
      </motion.section>

      <BottomSheet
        open={openAll}
        onClose={() => setOpenAll(false)}
        title="Barcha yutuqlar 🏆"
        subtitle={`${unlockedCount} ta ochilgan · Jami ${achievements.length} ta`}
      >
        <div className="grid grid-cols-2 gap-3">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`rounded-2xl p-4 border space-y-2 ${
                ach.unlocked
                  ? 'bg-[#14151C] border-[#C8F53A]/30'
                  : 'bg-[#14151C]/60 border-white/[0.04] opacity-55 grayscale'
              }`}
            >
              <div className="flex items-center justify-between">
                <Emoji symbol={ach.emoji} className="text-3xl" />
                {ach.unlocked ? (
                  <span className="text-[11px] font-bold text-[#C8F53A]">Ochilgan</span>
                ) : (
                  <Lock className="w-4 h-4 text-[#9CA3AF]" />
                )}
              </div>
              <div className="text-sm font-bold text-white">{ach.title}</div>
              <p className="text-[11px] text-[#9CA3AF] leading-relaxed">{ach.description}</p>
            </div>
          ))}
        </div>
      </BottomSheet>
    </>
  );
};
