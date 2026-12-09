import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BottomSheet } from '../BottomSheet';
import type { MetricHistoryPoint } from '../../types';
import type { StatMetricKey } from './StatCard';

interface StatDetailSheetProps {
  metric: StatMetricKey | null;
  onClose: () => void;
  data: MetricHistoryPoint[];
  currentValue: number;
}

const META: Record<
  StatMetricKey,
  { title: string; subtitle: string; color: string; unit: string; key: keyof MetricHistoryPoint }
> = {
  xp: {
    title: 'XP ballar dinamikasi',
    subtitle: "So'nggi 14 kunlik o'sish ko'rsatkichi",
    color: '#C8F53A',
    unit: ' XP',
    key: 'xp',
  },
  words: {
    title: "O'zlashtirilgan so'zlar",
    subtitle: "Kunlik yangi mustahkamlangan so'zlar",
    color: '#8B5CF6',
    unit: " so'z",
    key: 'words',
  },
  lessons: {
    title: 'Tugatilgan darslar',
    subtitle: 'Kunlik yakunlangan dars modullari',
    color: '#38BDF8',
    unit: ' dars',
    key: 'lessons',
  },
  accuracy: {
    title: 'Aniqlik darajasi',
    subtitle: "O'yinlar va mashqlardagi o'rtacha aniqlik",
    color: '#FB923C',
    unit: '%',
    key: 'accuracy',
  },
};

export const StatDetailSheet: React.FC<StatDetailSheetProps> = ({
  metric,
  onClose,
  data,
  currentValue,
}) => {
  const info = metric ? META[metric] : null;

  return (
    <BottomSheet
      open={Boolean(metric)}
      onClose={onClose}
      title={info?.title || ''}
      subtitle={info?.subtitle}
    >
      {info && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between bg-[#14151C] rounded-2xl p-4 border border-white/[0.05]">
            <span className="text-xs text-[#9CA3AF]">Joriy ko‘rsatkich</span>
            <span
              className="text-2xl font-extrabold font-mono-nums"
              style={{ color: info.color }}
            >
              {currentValue.toLocaleString('en-US')}
              {info.unit}
            </span>
          </div>

          <div className="h-[220px] w-full bg-[#14151C] rounded-2xl p-3 border border-white/[0.05]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id={`grad-${info.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={info.color} stopOpacity={0.38} />
                    <stop offset="95%" stopColor={info.color} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: '#9CA3AF', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval={2}
                />
                <YAxis
                  tick={{ fill: '#9CA3AF', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1E2029',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '14px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={info.key}
                  stroke={info.color}
                  strokeWidth={2.5}
                  fill={`url(#grad-${info.key})`}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </BottomSheet>
  );
};
