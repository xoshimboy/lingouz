import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLevel,
  calculateStreak,
  calculateAccuracy,
  computeGameWin,
  levenshteinDistance,
  calculateDictationResult,
  evaluateWordleGuess,
  getDifficultyConfig,
  selectSpacedRepetitionWords,
  calculateTranscriptSimilarity,
} from './logic';
import type { WordItem, WordProgress } from '../types';

test('calculateLevel derives CEFR levels and remaining XP accurately', () => {
  const b1 = calculateLevel(1660);
  assert.equal(b1.level, 'B1');
  assert.equal(b1.title, 'Intermediate');
  assert.equal(b1.nextLevel, 'B2');
  assert.equal(b1.xpToNext, 340);
  assert.deepEqual(b1.completedLevels, ['A1', 'A2']);

  const c2 = calculateLevel(6200);
  assert.equal(c2.level, 'C2');
  assert.equal(c2.nextLevel, null);
  assert.equal(c2.progressPct, 100);
});

test('calculateStreak increments on consecutive day, preserves same day, resets after missed day', () => {
  const sameDay = calculateStreak('2026-12-08', 12, '2026-12-08');
  assert.equal(sameDay.streak, 12);
  assert.equal(sameDay.isNewDay, false);

  const nextDay = calculateStreak('2026-12-08', 12, '2026-12-09');
  assert.equal(nextDay.streak, 13);
  assert.equal(nextDay.isNewDay, true);

  const missedDay = calculateStreak('2026-12-06', 12, '2026-12-08');
  assert.equal(missedDay.streak, 1);
  assert.equal(missedDay.isNewDay, true);
});

test('calculateAccuracy and computeGameWin enforce thresholds', () => {
  assert.equal(calculateAccuracy(0, 0), 0);
  assert.equal(calculateAccuracy(17, 20), 85);
  assert.equal(computeGameWin(60, 1), true);
  assert.equal(computeGameWin(59, 3), false);
  assert.equal(computeGameWin(90, 0), false);
});

test('levenshteinDistance and calculateDictationResult score partial matches', () => {
  assert.equal(levenshteinDistance('apple', 'apple'), 0);
  assert.equal(levenshteinDistance('aple', 'apple'), 1);

  const exact = calculateDictationResult('  Journey ', 'journey');
  assert.equal(exact.isExact, true);
  assert.equal(exact.accuracy, 100);

  const close = calculateDictationResult('journy', 'journey');
  assert.equal(close.isExact, false);
  assert.equal(close.isPartial, true);
  assert.ok(close.accuracy >= 80);
});

test('evaluateWordleGuess handles duplicate letters properly', () => {
  const res = evaluateWordleGuess('ALLEY', 'APPLE');
  // Target: A P P L E
  // Guess:  A L L E Y
  // A -> correct (0)
  // L -> present (1, since target has one L at index 3)
  // L -> absent (2, already used the single L)
  // E -> present (3, target has E at 4)
  // Y -> absent (4)
  assert.deepEqual(res, ['correct', 'present', 'absent', 'present', 'absent']);
});

test('getDifficultyConfig returns distinct parameters per difficulty', () => {
  assert.equal(getDifficultyConfig('easy').multiplier, 1);
  assert.equal(getDifficultyConfig('medium').lives, 3);
  assert.equal(getDifficultyConfig('hard').gridCols, 5);
});

test('selectSpacedRepetitionWords prioritizes wrong and unseen words over mastered words', () => {
  const sampleWords: WordItem[] = [
    { id: 'w1', en: 'apple', uz: 'olma', level: 'A1', category: 'food', example: '', exampleUz: '', ipa: '' },
    { id: 'w2', en: 'bridge', uz: "ko'prik", level: 'A2', category: 'city', example: '', exampleUz: '', ipa: '' },
    { id: 'w3', en: 'cloud', uz: 'bulut', level: 'A1', category: 'nature', example: '', exampleUz: '', ipa: '' },
  ];
  const progress: Record<string, WordProgress> = {
    w1: { correctCount: 4, wrongCount: 0, lastSeen: '2026-12-07' },
    w2: { correctCount: 0, wrongCount: 3, lastSeen: '2026-12-07' },
  };
  const selected = selectSpacedRepetitionWords(sampleWords, progress, 'easy', 2);
  assert.equal(selected[0].id, 'w2');
  assert.equal(selected[1].id, 'w3');
});

test('calculateTranscriptSimilarity scores spoken phrases accurately', () => {
  assert.equal(calculateTranscriptSimilarity('Resilient!', 'resilient'), 100);
  assert.ok(calculateTranscriptSimilarity('i said apple today', 'apple') >= 90);
});

import crypto from 'node:crypto';
import {
  applyWinterAndEventXp,
  getNewYearCountdown,
  getTashkentWeekInfo,
  isDefaultWinterSeason,
  isNewYearCelebrationDay,
} from './winter';
import {
  hashPasscode,
  parseMiniAppTelegramUser,
  signJwt,
  verifyJwt,
  verifyPasscode,
  verifyTelegramInitData,
} from '../../server/security';

test('Winter Mode seasonal logic, New Year fireworks day, and +10% XP bonus work accurately', () => {
  assert.equal(isDefaultWinterSeason(new Date('2026-12-08T12:00:00Z')), true);
  assert.equal(isDefaultWinterSeason(new Date('2026-01-15T12:00:00Z')), true);
  assert.equal(isDefaultWinterSeason(new Date('2026-07-15T12:00:00Z')), false);

  assert.equal(isNewYearCelebrationDay(new Date(2026, 11, 31, 12, 0, 0)), true);
  assert.equal(isNewYearCelebrationDay(new Date(2027, 0, 1, 12, 0, 0)), true);
  assert.equal(isNewYearCelebrationDay(new Date(2026, 11, 8, 12, 0, 0)), false);

  const countdown = getNewYearCountdown(new Date(2026, 11, 8, 12, 0, 0));
  assert.ok(countdown.days >= 23);
  assert.ok(countdown.formatted.includes('kun'));

  const boosted = applyWinterAndEventXp(100, { winterMode: true, winterBonusPct: 10, eventMultiplier: 1 });
  assert.equal(boosted.winterBonusXp, 10);
  assert.equal(boosted.totalXp, 110);

  const off = applyWinterAndEventXp(100, { winterMode: false, winterBonusPct: 10, eventMultiplier: 1 });
  assert.equal(off.winterBonusXp, 0);
  assert.equal(off.totalXp, 100);
});

test('getTashkentWeekInfo uses Monday UTC+5 boundary', () => {
  // Sunday 2026-12-06 20:00 UTC is Monday 2026-12-07 01:00 in Asia/Tashkent (UTC+5)
  const info = getTashkentWeekInfo(new Date('2026-12-06T20:00:00Z'));
  assert.equal(info.weekStartKey, '2026-12-07');
});

test('verifyTelegramInitData validates authentic HMAC-SHA256 payloads and rejects tampering', () => {
  const botToken = '123456:TEST_BOT_TOKEN';
  const authDate = Math.floor(Date.now() / 1000);
  const userJson = JSON.stringify({ id: 998877, first_name: 'Azizbek', username: 'aziz' });
  const pairs = [`auth_date=${authDate}`, `user=${userJson}`].sort();
  const dataCheckString = pairs.join('\n');
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const hash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  const initData = new URLSearchParams({
    auth_date: String(authDate),
    user: userJson,
    hash,
  }).toString();

  const verified = verifyTelegramInitData(initData, botToken);
  assert.ok(verified);
  assert.equal(verified?.user.id, 998877);

  const tampered = initData.replace('Azizbek', 'Hacker');
  assert.equal(verifyTelegramInitData(tampered, botToken), null);
});

test('signJwt/verifyJwt and hashPasscode/verifyPasscode work securely', () => {
  const secret = 'test-secret-key';
  const token = signJwt({ sub: 'u-1', kind: 'admin', role: 'owner', name: 'Owner' }, secret, 120);
  const decoded = verifyJwt(token, secret);
  assert.ok(decoded);
  assert.equal(decoded?.sub, 'u-1');
  assert.equal(verifyJwt(token, 'wrong-secret'), null);

  const hash = hashPasscode('StrongPass123!');
  assert.equal(verifyPasscode('StrongPass123!', hash), true);
  assert.equal(verifyPasscode('WrongPass', hash), false);
});

test('parseMiniAppTelegramUser extracts Telegram name and https photo_url safely without bot token', () => {
  const initData = new URLSearchParams({
    user: JSON.stringify({
      id: 55443322,
      first_name: 'Madina',
      last_name: 'Karimova',
      username: 'madina_uz',
      photo_url: 'https://t.me/i/userpic/320/madina.jpg',
    }),
    start_param: 'ref_100001',
  }).toString();

  const fromInit = parseMiniAppTelegramUser(initData);
  assert.ok(fromInit);
  assert.equal(fromInit?.user.id, 55443322);
  assert.equal(fromInit?.user.first_name, 'Madina');
  assert.equal(fromInit?.user.last_name, 'Karimova');
  assert.equal(fromInit?.user.photo_url, 'https://t.me/i/userpic/320/madina.jpg');
  assert.equal(fromInit?.startParam, 'ref_100001');

  const unsafe = parseMiniAppTelegramUser(undefined, {
    id: 778899,
    first_name: 'Xoshimboy',
    photo_url: 'javascript:alert(1)',
  });
  assert.ok(unsafe);
  assert.equal(unsafe?.user.first_name, 'Xoshimboy');
  assert.equal(unsafe?.user.photo_url, undefined);
});

