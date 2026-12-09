import React from 'react';
import { motion } from 'motion/react';

interface EqualizerProps {
  playing: boolean;
  compact?: boolean;
}

const HEIGHTS = [
  [4, 14, 6],
  [8, 18, 5],
  [5, 16, 9],
  [9, 13, 4],
  [4, 17, 7],
];

export const Equalizer: React.FC<EqualizerProps> = ({ playing, compact = false }) => {
  const barCount = compact ? 3 : 5;
  return (
    <div
      className={`inline-flex items-end gap-[2px] ${compact ? 'h-3.5' : 'h-5'}`}
      aria-hidden="true"
    >
      {HEIGHTS.slice(0, barCount).map((seq, i) => (
        <motion.span
          key={i}
          animate={
            playing
              ? { height: seq.map((h) => (compact ? Math.round(h * 0.7) : h)) }
              : { height: compact ? 3 : 4 }
          }
          transition={{
            repeat: playing ? Infinity : 0,
            duration: 0.65 + i * 0.11,
            ease: 'easeInOut',
          }}
          className={`w-[2.5px] rounded-full ${
            playing ? 'bg-[#C8F53A]' : 'bg-white/35'
          }`}
        />
      ))}
    </div>
  );
};
