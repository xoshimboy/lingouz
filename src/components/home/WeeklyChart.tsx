import React from 'react';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { getWeekdayIndexMonFirst } from '../../lib/logic';
import type { WeeklyDay } from '../../types';
import { Emoji } from '../Emoji';

interface WeeklyChartProps {
  weeklyActivity: WeeklyDay[];
}

export const WeeklyChart: React.FC<WeeklyChartProps> = ({ weeklyActivity }) => {
  const todayIdx = getWeekdayIndexMonFirst();
  const totalMinutes = weeklyActivity.reduce((sum, d) => sum + d.minutes, 0);

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: 0.15 }}
      className="card-surface p-5 space-y-3"
      aria-label="Haftalik faollik"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <span>Haftalik faollik</span>
          <Emoji symbol="📊" className="text-lg" />
        </h3>
        <span className="text-sm font-extrabold text-[#C8F53A] font-mono-nums">
          {totalMinutes} daq
        </span>
      </div>

      <div className="h-[156px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weeklyActivity} margin={{ top: 10, right: 2, left: 2, bottom: 0 }}>
            <XAxis
              dataKey="day"
              tick={{ fill: '#9CA3AF', fontSize: 12, fontWeight: 600 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.03)' }}
              formatter={(value) => [`${value} daqiqa`, 'Faollik']}
              contentStyle={{
                backgroundColor: '#1B1C24',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '14px',
                color: '#FFFFFF',
                fontSize: '12px',
              }}
            />
            <Bar dataKey="minutes" radius={[8, 8, 8, 8]} maxBarSize={28} animationDuration={700}>
              {weeklyActivity.map((entry) => {
                const isToday = entry.dayIndex === todayIdx;
                const active = entry.minutes > 0;
                const fill = isToday
                  ? '#C8F53A'
                  : active
                  ? 'rgba(200, 245, 58, 0.68)'
                  : 'rgba(255, 255, 255, 0.08)';
                return (
                  <Cell
                    key={entry.day}
                    fill={fill}
                    stroke={isToday ? '#E6FF80' : 'none'}
                    strokeWidth={isToday ? 1.5 : 0}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <p className="text-xs text-[#9CA3AF]">
        O‘tgan haftaga nisbatan{' '}
        <span className="text-[#C8F53A] font-bold">+18%</span> ko‘proq faollik
      </p>
    </motion.section>
  );
};
