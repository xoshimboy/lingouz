import React, { useEffect, useState } from 'react';
import { getNewYearCountdown } from '../../lib/winter';

export const NewYearCountdown: React.FC = () => {
  const [countdown, setCountdown] = useState(() => getNewYearCountdown());

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getNewYearCountdown());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  if (countdown.isNewYearDay) {
    return (
      <span className="text-xs font-extrabold text-[#C8F53A]">
        Yangi yilingiz bilan! 🎄 Bugun 2x XP
      </span>
    );
  }

  return (
    <span className="text-xs font-semibold text-sky-100/90 font-mono-nums">
      Yangi yilgacha: <strong className="text-[#C8F53A]">{countdown.formatted}</strong>
    </span>
  );
};
