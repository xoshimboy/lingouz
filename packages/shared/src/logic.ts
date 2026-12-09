import type { CEFRLevel } from './types.ts';

export function computeLevelFromXp(xp: number): CEFRLevel {
  if (xp >= 5500) return 'C2';
  if (xp >= 3500) return 'C1';
  if (xp >= 2000) return 'B2';
  if (xp >= 1000) return 'B1';
  if (xp >= 400) return 'A2';
  return 'A1';
}

export function computeWinterBonusXp(
  rawXp: number,
  winterMode: boolean,
  winterBonusPct = 10,
  eventMultiplier = 1
): { totalXp: number; winterBonusXp: number } {
  const afterEvent = Math.round(Math.max(0, rawXp) * Math.max(1, eventMultiplier));
  if (!winterMode) return { totalXp: afterEvent, winterBonusXp: 0 };
  const bonus = Math.max(1, Math.round((afterEvent * winterBonusPct) / 100));
  return { totalXp: afterEvent + bonus, winterBonusXp: bonus };
}
