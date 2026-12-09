import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { ArrowRight } from 'lucide-react';
import { useLingoStore } from '../../store/useLingoStore';
import { Emoji } from '../Emoji';

interface DailyGoalCardProps {
  todayMinutes: number;
  goalMinutes: number;
  onContinue: () => void;
}

export const DailyGoalCard: React.FC<DailyGoalCardProps> = ({
  todayMinutes,
  goalMinutes,
  onContinue,
}) => {
  const winterMode = useLingoStore((s) => s.winterMode);
  const ratio = Math.min(1, todayMinutes / Math.max(1, goalMinutes));
  const reached = todayMinutes >= goalMinutes;
  const remaining = Math.max(0, goalMinutes - todayMinutes);
  const celebratedRef = useRef(false);

  useEffect(() => {
    if (reached && !celebratedRef.current) {
      celebratedRef.current = true;
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.35 },
        colors: winterMode
          ? ['#E0F2FE', '#FFFFFF', '#38BDF8', '#C8F53A']
          : ['#C8F53A', '#8B5CF6', '#38BDF8', '#FB923C'],
      });
    } else if (!reached) {
      celebratedRef.current = false;
    }
  }, [reached, winterMode]);

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  let motivation = "Bugungi mashg'ulotni boshlash uchun ajoyib payt!";
  if (reached) {
    motivation = 'Maqsad bajarildi!';
  } else if (remaining <= 5) {
    motivation = `Atigi ${remaining} daqiqa qoldi, deyarli tayyor!`;
  } else if (todayMinutes > 0) {
    motivation = `Yana ${remaining} daqiqa qoldi!`;
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="relative overflow-hidden rounded-[24px] p-5 border border-white/[0.07] bg-gradient-to-br from-[#232634] via-[#1E2029] to-[#171922] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
      aria-label="Kunlik maqsad"
    >
      {winterMode && (
        <svg
          viewBox="0 0 360 18"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 right-0 w-full h-3.5 opacity-90 z-20"
        >
          <path
            d="M0 0 L360 0 L360 6 C332 14, 305 4, 275 10 C244 16, 220 5, 190 11 C158 17, 130 4, 98 11 C68 17, 36 5, 0 9 Z"
            fill="rgba(224, 242, 254, 0.88)"
          />
        </svg>
      )}
      <div
        className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#C8F53A]/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9CA3AF]">
            <span>Kunlik maqsad</span>
            <Emoji symbol={reached ? '🎉' : '🎯'} className="text-sm" />
          </div>

          <h2 className="text-xl font-extrabold text-white leading-tight">
            {reached ? (
              <span className="text-[#C8F53A] inline-flex items-center gap-1.5">
                Maqsad bajarildi! <Emoji symbol="🎉" className="text-xl" />
              </span>
            ) : (
              <span>
                <span className="font-mono-nums text-[#C8F53A]">{todayMinutes}</span>
                <span className="text-white/60 font-mono-nums">/{goalMinutes}</span> daqiqa
              </span>
            )}
          </h2>

          <p className="text-xs text-[#9CA3AF] leading-relaxed">{motivation}</p>

          <button
            type="button"
            onClick={onContinue}
            className="mt-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#C8F53A] text-[#14151C] font-bold text-sm hover:brightness-105 active:scale-[0.96] transition cursor-pointer shadow-[0_8px_20px_rgba(200,245,58,0.22)]"
          >
            <span>Davom etish</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>

        <div className="relative w-[108px] h-[108px] shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 108 108" aria-hidden="true">
            <circle
              cx="54"
              cy="54"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="9"
            />
            <motion.circle
              cx="54"
              cy="54"
              r={radius}
              fill="none"
              stroke="#C8F53A"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-lg font-extrabold text-white font-mono-nums">
              {Math.round(ratio * 100)}%
            </span>
            <span className="text-[10px] font-medium text-[#9CA3AF]">bugun</span>
          </div>
        </div>
      </div>
    </motion.section>
  );
};
