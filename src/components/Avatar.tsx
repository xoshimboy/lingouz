import React, { useState } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  sizeClass?: string;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  sizeClass = 'w-10 h-10',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'U';

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-gradient-to-br from-[#2A2B35] to-[#1E2029] text-[#C8F53A] font-bold text-sm flex items-center justify-center shrink-0 select-none ${className}`}
        aria-label={name}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-full object-cover shrink-0 bg-[#2A2B35] ${className}`}
    />
  );
};
