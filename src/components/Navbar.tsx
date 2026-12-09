import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Brain, Gamepad2, Home, PackageSearch, Store } from 'lucide-react';
import { useLingoStore } from '../store/useLingoStore';
import { Avatar } from './Avatar';
import type { TabId } from '../types';

interface NavbarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenProfile: () => void;
  avatarSrc: string;
  userName: string;
  hidden: boolean;
}

const TABS: Array<{
  id: TabId;
  label: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'home', label: 'Bosh sahifa', Icon: Home },
  { id: 'games', label: "O'yinlar", Icon: Gamepad2 },
  { id: 'xotira', label: 'Xotira', Icon: Brain },
  { id: 'lessons', label: 'Darslar', Icon: PackageSearch },
  { id: 'dictionary', label: "Lug'at", Icon: Store },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  onOpenProfile,
  avatarSrc,
  userName,
  hidden,
}) => {
  const winterMode = useLingoStore((s) => s.winterMode);

  return (
    <AnimatePresence>
      {!hidden && (
        <motion.div
          initial={{ y: 110, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 110, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          className="fixed bottom-3 left-2 right-2 sm:left-3 sm:right-3 z-40 mx-auto max-w-[468px] pb-[env(safe-area-inset-bottom)] pointer-events-none"
        >
          <nav
            role="tablist"
            aria-label="Asosiy navigatsiya"
            className="pointer-events-auto flex items-center justify-between h-[72px] pl-1.5 pr-1.5 rounded-full bg-[#1B1C24]/95 backdrop-blur-xl border border-white/[0.07] shadow-[0_14px_40px_rgba(0,0,0,0.65)]"
          >
            <div className="flex items-center flex-1 justify-between gap-0.5 pr-1 min-w-0">
              {TABS.map(({ id, label, Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={label}
                    onClick={() => onSelectTab(id)}
                    className={`relative flex flex-col items-center justify-center min-h-[52px] min-w-[44px] flex-1 px-0.5 py-2 rounded-full transition-transform active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[#C8F53A] ${
                      isActive ? 'text-[#C8F53A]' : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="activeNavPill"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-[#2A2B35] border border-white/[0.06] overflow-visible"
                        aria-hidden="true"
                      >
                        {winterMode && (
                          <svg
                            viewBox="0 0 64 10"
                            className="absolute -top-1 left-1/2 -translate-x-1/2 w-10 h-2.5 drop-shadow-[0_1px_2px_rgba(186,230,253,0.45)]"
                          >
                            <path
                              d="M4 7 C10 1, 20 1, 28 5 C35 8, 43 1, 52 4 C57 5.5, 60 7, 60 7 L56 8 C48 8, 42 5, 34 7 C25 9, 16 6, 6 8 Z"
                              fill="#F0F9FF"
                            />
                          </svg>
                        )}
                      </motion.span>
                    )}
                    <Icon
                      className="relative z-10 w-5 h-5 shrink-0"
                      strokeWidth={2}
                    />
                    <span
                      className={`relative z-10 text-[9px] tracking-tight sm:text-[10.5px] sm:tracking-normal leading-tight mt-1 whitespace-nowrap ${
                        isActive ? 'font-bold text-[#C8F53A]' : 'font-semibold'
                      }`}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Profil va sozlamalar"
              className="relative shrink-0 w-[48px] h-[48px] sm:w-[56px] sm:h-[56px] rounded-full p-[2px] border border-white/25 hover:border-[#C8F53A]/70 active:scale-[0.95] transition focus-visible:outline-2 focus-visible:outline-[#C8F53A]"
            >
              <Avatar src={avatarSrc} name={userName} sizeClass="w-full h-full" />
            </button>
          </nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
