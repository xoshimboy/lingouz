import React from 'react';
import { motion } from 'motion/react';
import { isNewYearCelebrationDay } from '../../lib/winter';
import { Emoji } from '../Emoji';
import { NewYearCountdown } from './NewYearCountdown';

interface WinterBannerProps {
  winterBonusPct?: number;
}

export const WinterBanner: React.FC<WinterBannerProps> = ({ winterBonusPct = 10 }) => {
  const isNewYear = isNewYearCelebrationDay();

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      aria-label="Qishki mavsum"
      className="relative overflow-hidden rounded-[22px] px-4 py-3 border border-sky-300/15 bg-gradient-to-r from-[#1B2434]/95 via-[#1D2231]/95 to-[#1B2724]/95 backdrop-blur-md shadow-[inset_0_1px_0_rgba(224,242,254,0.12)]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5">
            <h2 className="text-sm font-extrabold text-white truncate">
              {isNewYear ? "Yangi yilingiz bilan! 🎄" : "Qishki o'rganish mavsumi"}
            </h2>
            {!isNewYear && <Emoji symbol="❄️" className="text-sm shrink-0" />}
          </div>
          <NewYearCountdown />
        </div>

        <div className="shrink-0 text-right">
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#C8F53A]">
            <Emoji symbol="❄️" className="text-xs" />
            <span>+{winterBonusPct}% qishki bonus</span>
          </span>
        </div>
      </div>
    </motion.section>
  );
};
