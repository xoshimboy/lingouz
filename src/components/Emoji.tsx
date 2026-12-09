import React from 'react';
import { AppleIcon, hasAppleIcon } from './AppleIcon';

interface EmojiProps {
  symbol: string;
  label?: string;
  className?: string;
}

export const Emoji: React.FC<EmojiProps> = ({ symbol, label, className = '' }) => {
  if (hasAppleIcon(symbol)) {
    return (
      <span
        className={`inline-flex items-center justify-center select-none ${className}`}
        role={label ? 'img' : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
      >
        <AppleIcon symbol={symbol} />
      </span>
    );
  }

  return (
    <span
      className={`emoji-apple inline-flex items-center justify-center select-none ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {symbol}
    </span>
  );
};
