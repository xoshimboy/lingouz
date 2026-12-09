import type { SnowIntensity } from '../types';

/**
 * Winter Mode defaults ON from Dec 1 through Feb 28 (inclusive).
 */
export function isDefaultWinterSeason(date: Date = new Date()): boolean {
  const month = date.getMonth(); // 0 = Jan, 1 = Feb, 11 = Dec
  return month === 11 || month === 0 || month === 1;
}

/**
 * Dec 31 and Jan 1 unlock New Year fireworks and 2x XP celebration.
 */
export function isNewYearCelebrationDay(date: Date = new Date()): boolean {
  const month = date.getMonth();
  const day = date.getDate();
  return (month === 11 && day === 31) || (month === 0 && day === 1);
}

export interface NewYearCountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  formatted: string;
  isNewYearDay: boolean;
}

export function getNewYearCountdown(now: Date = new Date()): NewYearCountdownParts {
  const isNewYearDay = isNewYearCelebrationDay(now);
  const currentYear = now.getFullYear();
  const targetYear = now.getMonth() === 0 && now.getDate() === 1 ? currentYear : currentYear + 1;
  const target = new Date(targetYear, 0, 1, 0, 0, 0, 0);
  const diffMs = Math.max(0, target.getTime() - now.getTime());

  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  return {
    days,
    hours,
    minutes,
    seconds,
    formatted: `${days} kun ${hh}:${mm}:${ss}`,
    isNewYearDay,
  };
}

export function applyWinterAndEventXp(
  baseXp: number,
  options: { winterMode: boolean; winterBonusPct?: number; eventMultiplier?: number }
): { totalXp: number; winterBonusXp: number } {
  const safeBase = Math.max(0, Math.round(baseXp));
  const eventMult = Math.max(1, options.eventMultiplier ?? 1);
  const afterEvent = Math.round(safeBase * eventMult);
  if (!options.winterMode) {
    return { totalXp: afterEvent, winterBonusXp: 0 };
  }
  const pct = Math.max(0, options.winterBonusPct ?? 10);
  const winterBonusXp = Math.max(1, Math.round((afterEvent * pct) / 100));
  return {
    totalXp: afterEvent + winterBonusXp,
    winterBonusXp,
  };
}

export function getSnowParticleCount(
  viewportWidth: number,
  intensity: SnowIntensity,
  hardwareConcurrency: number = 4,
  lowPower: boolean = false
): number {
  const isMobile = viewportWidth < 768;
  let base = isMobile ? 60 : 120;
  if (intensity === 'low') base = Math.round(base * 0.5);
  else if (intensity === 'high') base = Math.round(base * 1.45);

  if (lowPower || hardwareConcurrency <= 2) {
    base = Math.round(base * 0.45);
  }
  return Math.max(18, Math.min(180, base));
}

/**
 * Asia/Tashkent is permanently UTC+5 (no DST).
 * Returns Monday 00:00:00 UTC+5 week key (YYYY-MM-DD) and countdown to Sunday 23:59:59 UTC+5.
 */
export function getTashkentWeekInfo(now: Date = new Date()): {
  weekStartKey: string;
  msUntilReset: number;
  countdownFormatted: string;
} {
  const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
  const shifted = new Date(now.getTime() + TASHKENT_OFFSET_MS);
  const day = shifted.getUTCDay(); // 0=Sun..6=Sat
  const diffToMon = day === 0 ? -6 : 1 - day;

  const mon = new Date(
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate() + diffToMon, 0, 0, 0, 0)
  );
  const nextMon = new Date(mon.getTime() + 7 * 24 * 60 * 60 * 1000);

  const y = mon.getUTCFullYear();
  const m = String(mon.getUTCMonth() + 1).padStart(2, '0');
  const d = String(mon.getUTCDate()).padStart(2, '0');
  const weekStartKey = `${y}-${m}-${d}`;

  const msUntilReset = Math.max(0, nextMon.getTime() - shifted.getTime());
  const totalSec = Math.floor(msUntilReset / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = String(Math.floor((totalSec % 86400) / 3600)).padStart(2, '0');
  const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');

  return {
    weekStartKey,
    msUntilReset,
    countdownFormatted: `${days}k ${hrs}:${mins}:${secs}`,
  };
}
