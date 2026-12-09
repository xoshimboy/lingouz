import React from 'react';
import { Bell } from 'lucide-react';
import { Avatar } from './Avatar';
import { Emoji } from './Emoji';
import { getGreetingByHour } from '../lib/logic';
import { useLingoStore } from '../store/useLingoStore';

interface HeaderProps {
  name: string;
  avatar: string;
  streak: number;
  unreadCount: number;
  onOpenStreak: () => void;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  name,
  avatar,
  streak,
  unreadCount,
  onOpenStreak,
  onOpenNotifications,
  onOpenProfile,
}) => {
  const greeting = getGreetingByHour(new Date().getHours());
  const winterMode = useLingoStore((s) => s.winterMode);

  return (
    <header className="sticky top-0 z-30 -mx-4 px-4 py-3 bg-[#14151C]/80 backdrop-blur-xl border-b border-white/[0.04] flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenProfile}
          aria-label="Profilni ochish"
          className="relative rounded-full p-[1.5px] border border-white/20 active:scale-[0.96] transition shrink-0 cursor-pointer"
        >
          <Avatar src={avatar} name={name} sizeClass="w-11 h-11" />
          {winterMode && (
            <span
              aria-hidden="true"
              className="absolute -top-2 -right-1.5 text-sm leading-none rotate-12 drop-shadow"
            >
              <Emoji symbol="🎅" />
            </span>
          )}
        </button>
        <div className="min-w-0">
          <h1 className="text-[17px] font-bold text-white truncate flex items-center gap-1.5">
            <span className="truncate">
              {greeting}, {name}!
            </span>
            <Emoji symbol="👋" className="text-lg shrink-0" />
          </h1>
          <p className="text-xs text-[#9CA3AF] truncate">
            Bugun inglizcha o‘rganamizmi?
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenStreak}
          aria-label={`Streak: ${streak} kun`}
          className="min-h-[44px] px-3 rounded-full bg-[#1E2029] border border-white/[0.07] flex items-center gap-1.5 text-sm font-bold text-white hover:border-[#FB923C]/50 active:scale-[0.96] transition cursor-pointer"
        >
          <Emoji symbol="🔥" className="text-base" />
          <span className="tabular-nums">{streak} kun</span>
          {winterMode && <Emoji symbol="❄️" className="text-xs" />}
        </button>

        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label="Bildirishnomalar"
          className="relative min-w-[44px] min-h-[44px] rounded-full bg-[#1E2029] border border-white/[0.07] flex items-center justify-center text-white hover:border-white/20 active:scale-[0.96] transition"
        >
          <Bell className="w-5 h-5" strokeWidth={2} />
          {unreadCount > 0 && (
            <span
              className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#C8F53A] ring-2 ring-[#1E2029]"
              aria-label={`${unreadCount} ta o‘qilmagan xabar`}
            />
          )}
        </button>
      </div>
    </header>
  );
};
