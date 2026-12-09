import React from 'react';
import type { NotificationItem } from '../../types';
import { BottomSheet } from '../BottomSheet';
import { Emoji } from '../Emoji';

interface NotificationsSheetProps {
  open: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
}

export const NotificationsSheet: React.FC<NotificationsSheetProps> = ({
  open,
  onClose,
  notifications,
  onMarkAllRead,
}) => {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Bildirishnomalar"
      subtitle="So'nggi yangiliklar va eslatmalar"
    >
      <div className="space-y-3">
        {notifications.length > 0 && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-bold text-[#C8F53A] hover:underline min-h-[36px] px-2 cursor-pointer"
            >
              Barchasini o‘qilgan deb belgilash
            </button>
          </div>
        )}

        {notifications.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#14151C] border border-white/[0.04] text-center text-xs text-[#9CA3AF]">
            Hozircha yangi bildirishnomalar yo‘q.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-2xl border flex items-start gap-3 ${
                n.read
                  ? 'bg-[#14151C] border-white/[0.04]'
                  : 'bg-[#14151C] border-[#C8F53A]/35'
              }`}
            >
              <div className="w-10 h-10 rounded-2xl bg-[#2A2B35] flex items-center justify-center shrink-0">
                <Emoji symbol={n.emoji} className="text-xl" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-white truncate">{n.title}</h4>
                  {!n.read && (
                    <span className="w-2 h-2 rounded-full bg-[#C8F53A] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-[#9CA3AF] mt-1 leading-relaxed">{n.body}</p>
                <span className="text-[11px] text-[#9CA3AF]/70 mt-1.5 block">{n.time}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </BottomSheet>
  );
};
