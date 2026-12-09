import React from 'react';
import { getTodayDateString } from '../../lib/logic';
import { BottomSheet } from '../BottomSheet';
import { Emoji } from '../Emoji';

interface StreakCalendarSheetProps {
  open: boolean;
  onClose: () => void;
  streak: number;
  bestStreak: number;
  activeDates: string[];
}

export const StreakCalendarSheet: React.FC<StreakCalendarSheetProps> = ({
  open,
  onClose,
  streak,
  bestStreak,
  activeDates,
}) => {
  const today = new Date();
  const days = Array.from({ length: 30 }, (_, idx) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (29 - idx));
    const dateStr = getTodayDateString(d);
    return {
      dateStr,
      dayNum: d.getDate(),
      active: activeDates.includes(dateStr),
      isToday: idx === 29,
    };
  });

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Streak taqvimi 🔥"
      subtitle="So'nggi 30 kunlik muntazamlik"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#14151C] rounded-2xl p-4 border border-white/[0.05]">
            <div className="text-xs text-[#9CA3AF]">Joriy streak</div>
            <div className="text-2xl font-extrabold text-[#FB923C] font-mono-nums mt-1 flex items-center gap-1.5">
              <Emoji symbol="🔥" className="text-xl" />
              <span>{streak} kun</span>
            </div>
          </div>
          <div className="bg-[#14151C] rounded-2xl p-4 border border-white/[0.05]">
            <div className="text-xs text-[#9CA3AF]">Eng yaxshi natija</div>
            <div className="text-2xl font-extrabold text-[#C8F53A] font-mono-nums mt-1">
              {bestStreak} kun
            </div>
          </div>
        </div>

        <div className="bg-[#14151C] rounded-2xl p-4 border border-white/[0.05]">
          <div className="grid grid-cols-6 gap-2">
            {days.map((d) => (
              <div
                key={d.dateStr}
                className={`h-11 rounded-xl flex flex-col items-center justify-center text-xs font-bold font-mono-nums border ${
                  d.active
                    ? 'bg-[#C8F53A]/15 border-[#C8F53A]/50 text-[#C8F53A]'
                    : 'bg-[#1E2029] border-white/[0.04] text-[#9CA3AF]/50'
                } ${d.isToday ? 'ring-2 ring-white/40' : ''}`}
              >
                <span>{d.dayNum}</span>
                {d.active && <span className="text-[9px] leading-none mt-0.5">●</span>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
};
