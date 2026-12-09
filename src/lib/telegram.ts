import { useEffect } from 'react';

interface TelegramWebAppLike {
  initData?: string;
  initDataUnsafe?: {
    user?: {
      id: number;
      first_name: string;
      last_name?: string;
      username?: string;
      photo_url?: string;
      language_code?: string;
    };
    start_param?: string;
  };
  colorScheme?: 'dark' | 'light';
  themeParams?: Record<string, string>;
  ready?: () => void;
  expand?: () => void;
  enableClosingConfirmation?: () => void;
  disableClosingConfirmation?: () => void;
  disableVerticalSwipes?: () => void;
  enableVerticalSwipes?: () => void;
  BackButton?: {
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
  MainButton?: {
    setText: (text: string) => void;
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
  safeAreaInset?: { top?: number; bottom?: number };
}

export function getTelegramWebApp(): TelegramWebAppLike | null {
  if (typeof window === 'undefined') return null;
  const tg = (window as unknown as { Telegram?: { WebApp?: TelegramWebAppLike } }).Telegram?.WebApp;
  return tg || null;
}

export function initTelegramMiniApp(): {
  isTelegram: boolean;
  initData: string;
  referralCode: string | null;
} {
  const tg = getTelegramWebApp();
  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const urlRef = params?.get('startapp') || params?.get('start') || null;
  const startParam = tg?.initDataUnsafe?.start_param || urlRef || null;
  const referralCode =
    startParam && startParam.startsWith('ref_') ? startParam.slice(4) : null;

  if (tg) {
    try {
      tg.ready?.();
      tg.expand?.();
      if (tg.safeAreaInset?.bottom) {
        document.documentElement.style.setProperty(
          '--tg-safe-bottom',
          `${tg.safeAreaInset.bottom}px`
        );
      }
      if (tg.safeAreaInset?.top) {
        document.documentElement.style.setProperty(
          '--tg-safe-top',
          `${tg.safeAreaInset.top}px`
        );
      }
    } catch {
      // Safe fallback outside Telegram client
    }
  }

  return {
    isTelegram: Boolean(tg && tg.initData),
    initData: tg?.initData || '',
    referralCode,
  };
}

export function useTelegramGameGuard(active: boolean, onBack?: () => void): void {
  useEffect(() => {
    const tg = getTelegramWebApp();
    if (!tg) return;
    if (active) {
      try {
        tg.disableVerticalSwipes?.();
        tg.enableClosingConfirmation?.();
        if (onBack && tg.BackButton) {
          tg.BackButton.show();
          tg.BackButton.onClick(onBack);
        }
      } catch {
        // ignore
      }
      return () => {
        try {
          tg.enableVerticalSwipes?.();
          tg.disableClosingConfirmation?.();
          if (onBack && tg.BackButton) {
            tg.BackButton.offClick(onBack);
            tg.BackButton.hide();
          }
        } catch {
          // ignore
        }
      };
    }
    return undefined;
  }, [active, onBack]);
}
