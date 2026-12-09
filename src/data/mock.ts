import { getTodayDateString } from '../lib/logic';
import type {
  Achievement,
  DailyChallenge,
  GameId,
  GameStat,
  LeaderboardEntry,
  LessonItem,
  MetricHistoryPoint,
  NotificationItem,
  UserProfile,
  UserStats,
  WeeklyDay,
} from '../types';

export const AVATAR_AZIZ = '/src/assets/images/avatar_aziz_1796740666675.jpg';
export const AVATAR_MADINA = '/src/assets/images/avatar_madina_1796740668015.jpg';
export const AVATAR_JASUR = '/src/assets/images/avatar_jasur_1796740667413.jpg';
export const AVATAR_SEVARA = '/src/assets/images/avatar_sevara_1796740668553.jpg';

export const INITIAL_USER: UserProfile = {
  name: 'Aziz',
  avatar: AVATAR_AZIZ,
  xp: 1660,
  level: 'B1',
  streak: 12,
  lastPlayDate: getTodayDateString(),
  coins: 120,
  dailyGoalMinutes: 20,
  todayMinutes: 13,
};

export const INITIAL_STATS: UserStats = {
  totalXp: 1660,
  wordsMastered: 142,
  lessonsCompleted: 18,
  gamesPlayed: 24,
  gamesWon: 19,
  correctAnswers: 246,
  totalAnswers: 280,
  accuracy: 88,
  bestStreak: 12,
};

export const INITIAL_GAME_STATS: Record<GameId, GameStat> = {
  'memory-match': { played: 6, won: 5, highScore: 920, bestTime: 38, totalXp: 310, lastPlayed: '2026-12-07T18:20:00.000Z' },
  'speed-quiz': { played: 8, won: 6, highScore: 1180, bestTime: 46, totalXp: 460, lastPlayed: '2026-12-07T19:10:00.000Z' },
  'listening-dictation': { played: 3, won: 2, highScore: 760, bestTime: 62, totalXp: 190, lastPlayed: '2026-12-06T16:40:00.000Z' },
  'word-scramble': { played: 3, won: 3, highScore: 840, bestTime: 51, totalXp: 215, lastPlayed: '2026-12-06T12:15:00.000Z' },
  'sentence-builder': { played: 2, won: 1, highScore: 650, bestTime: 74, totalXp: 130, lastPlayed: '2026-12-05T15:00:00.000Z' },
  'pronunciation-coach': { played: 1, won: 1, highScore: 540, bestTime: 49, totalXp: 90, lastPlayed: '2026-12-05T10:30:00.000Z' },
  'true-false-blitz': { played: 1, won: 1, highScore: 890, bestTime: 60, totalXp: 115, lastPlayed: '2026-12-04T20:05:00.000Z' },
};

export const INITIAL_DAILY_CHALLENGES: DailyChallenge[] = [
  {
    id: 'ch-words',
    title: "10 ta yangi so'z o'rgan",
    type: 'learn_words',
    target: 10,
    progress: 6,
    xpReward: 50,
    claimed: false,
  },
  {
    id: 'ch-game',
    title: "1 ta o'yin o'yna",
    type: 'play_game',
    target: 1,
    progress: 0,
    xpReward: 30,
    claimed: false,
  },
  {
    id: 'ch-pron',
    title: 'Talaffuz mashqi',
    type: 'pronunciation',
    target: 1,
    progress: 0,
    xpReward: 40,
    claimed: false,
  },
];

export const INITIAL_ACHIEVEMENTS: Achievement[] = [
  { id: 'ach-first-win', title: "Birinchi g'alaba", description: "Birinchi o'yinda 60%+ aniqlik bilan yuting", emoji: '🥇', unlocked: true, unlockedAt: '2026-12-01T10:00:00.000Z' },
  { id: 'ach-10-games', title: "10 ta o'yin", description: "Jami 10 ta o'yin yakunlang", emoji: '🎮', unlocked: true, unlockedAt: '2026-12-04T12:00:00.000Z' },
  { id: 'ach-7-streak', title: '7 kunlik streak', description: 'Ketma-ket 7 kun faol bo‘ling', emoji: '🔥', unlocked: true, unlockedAt: '2026-12-05T09:00:00.000Z' },
  { id: 'ach-100-words', title: "100 so'z", description: "100 ta so'zni to'liq o'zlashtiring", emoji: '📚', unlocked: true, unlockedAt: '2026-12-06T18:00:00.000Z' },
  { id: 'ach-perfect', title: "Mukammal o'yin", description: "Biror o'yinda 100% aniqlik qayd eting", emoji: '💯', unlocked: false, unlockedAt: null },
  { id: 'ach-lightning', title: 'Tezkor chaqmoq', description: 'Tezkor testda 1200+ ball to‘plang', emoji: '⚡', unlocked: false, unlockedAt: null },
  { id: 'ach-speaker', title: 'Ravon talaffuz', description: 'Talaffuz mashqida 3 marta yuting', emoji: '🎤', unlocked: false, unlockedAt: null },
  { id: 'ach-master', title: 'C1 Cho‘qqisi', description: 'B2 darajasini yakunlab C1 ga chiqing', emoji: '👑', unlocked: false, unlockedAt: null },
];

export const INITIAL_WEEKLY_ACTIVITY: WeeklyDay[] = [
  { day: 'Du', dayIndex: 0, minutes: 24 },
  { day: 'Se', dayIndex: 1, minutes: 18 },
  { day: 'Ch', dayIndex: 2, minutes: 32 },
  { day: 'Pa', dayIndex: 3, minutes: 15 },
  { day: 'Ju', dayIndex: 4, minutes: 28 },
  { day: 'Sh', dayIndex: 5, minutes: 0 },
  { day: 'Ya', dayIndex: 6, minutes: 13 },
];

export const INITIAL_LEADERBOARD: LeaderboardEntry[] = [
  { id: 'u-madina', name: 'Madina Karimova', avatar: AVATAR_MADINA, weeklyXp: 640, level: 'B2' },
  { id: 'u-jasur', name: 'Jasur Alimov', avatar: AVATAR_JASUR, weeklyXp: 510, level: 'B1' },
  { id: 'u-sevara', name: 'Sevara Toshmatova', avatar: AVATAR_SEVARA, weeklyXp: 445, level: 'B1' },
  { id: 'u-self', name: 'Aziz', avatar: AVATAR_AZIZ, weeklyXp: 325, level: 'B1', isUser: true },
  { id: 'u-bobur', name: 'Bobur Rahimov', avatar: '', weeklyXp: 280, level: 'A2' },
  { id: 'u-dilnoza', name: 'Dilnoza Umarova', avatar: '', weeklyXp: 210, level: 'A2' },
];

export const INITIAL_LESSONS: LessonItem[] = [
  {
    id: 'lesson-present-perfect',
    title: 'Present Perfect Tense',
    subtitle: 'Tajriba va hozirgi natija haqida gapirish',
    emoji: '⏳',
    level: 'B1',
    progress: 68,
    durationMin: 12,
    topics: ['have / has + V3', 'for vs since', 'already, yet, ever'],
    practiceWords: ['w064', 'w065', 'w069', 'w078'],
    grammarTip: "O'tmishda sodir bo'lib, natijasi hozir ko'rinib turgan ish-harakatlarda 'have/has + V3' ishlatiladi.",
  },
  {
    id: 'lesson-phrasal-verbs',
    title: 'Kundalik Phrasal Verbs',
    subtitle: 'Tabiiy suhbatda eng ko‘p ishlatiladigan fe’llar',
    emoji: '🚀',
    level: 'B2',
    progress: 40,
    durationMin: 15,
    topics: ['figure out', 'look forward to', 'carry on', 'come across'],
    practiceWords: ['w092', 'w093', 'w094', 'w095'],
    grammarTip: "Phrasal verb ma'nosi ko'pincha asosiy fe'ldan farq qiladi, shuning uchun ularni gap ichida yodlang.",
  },
  {
    id: 'lesson-conditionals',
    title: 'Shart gaplar (Conditionals)',
    subtitle: 'Real va noreal vaziyatlarni ifodalash',
    emoji: '🔀',
    level: 'B1',
    progress: 25,
    durationMin: 14,
    topics: ['Zero & First Conditional', 'Second Conditional', 'Unless'],
    practiceWords: ['w067', 'w068', 'w075', 'w085'],
    grammarTip: "Birinchi shart gapda 'If' qismida kelasi zamon (will) emas, Present Simple ishlatiladi.",
  },
  {
    id: 'lesson-travel-dialogue',
    title: 'Sayohat va Aeroport',
    subtitle: 'Ro‘yxatdan o‘tish va yo‘l so‘rash iboralari',
    emoji: '✈️',
    level: 'A2',
    progress: 100,
    durationMin: 10,
    topics: ['Boarding pass', 'Asking directions', 'Hotel check-in'],
    practiceWords: ['w042', 'w043', 'w048', 'w041'],
    grammarTip: "Xushmuomala savollar uchun 'Could you tell me where...' iborasidan foydalaning.",
  },
  {
    id: 'lesson-idioms',
    title: 'Inglizcha Idiomalar',
    subtitle: 'Nutqni jonli va ishonchli qiluvchi iboralar',
    emoji: '💎',
    level: 'C1',
    progress: 10,
    durationMin: 16,
    topics: ['Break the ice', 'Go the extra mile', 'Read between the lines'],
    practiceWords: ['w096', 'w097', 'w126', 'w134'],
    grammarTip: "Idiomalar so'zma-so'z tarjima qilinmaydi; ularni vaziyat bilan birga eslab qoling.",
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    title: '12 kunlik streak davom etmoqda!',
    body: "Bugungi maqsadga atigi 7 daqiqa qoldi. Zanjirni uzmang!",
    time: '12 daqiqa oldin',
    read: false,
    emoji: '🔥',
  },
  {
    id: 'n2',
    title: 'Kunlik o‘yin tayyor (x2 XP)',
    body: "Bugungi tanlangan o'yinda ikki barobar XP yutib oling.",
    time: '2 soat oldin',
    read: false,
    emoji: '⚡',
  },
  {
    id: 'n3',
    title: 'Jasur sizdan 185 XP oldinda',
    body: "Haftalik reytingda kuchli uchlikka kirish uchun yana bir necha o'yin o'ynang.",
    time: 'Kecha',
    read: true,
    emoji: '🏆',
  },
];

export const INITIAL_METRIC_HISTORY: MetricHistoryPoint[] = Array.from({ length: 14 }, (_, idx) => {
  const dayNum = idx + 1;
  return {
    day: `${dayNum}-kun`,
    xp: 75 + ((idx * 23) % 90),
    words: 4 + ((idx * 3) % 10),
    lessons: idx % 2 === 0 ? 1 : 2,
    accuracy: 78 + ((idx * 5) % 18),
  };
});

export const INITIAL_GAME_HISTORY = [
  {
    id: 'h-seed-1',
    gameId: 'speed-quiz' as GameId,
    score: 1040,
    xp: 85,
    accuracy: 87,
    duration: 52,
    won: true,
    difficulty: 'medium' as const,
    date: '2026-12-07T19:10:00.000Z',
  },
  {
    id: 'h-seed-2',
    gameId: 'memory-match' as GameId,
    score: 920,
    xp: 70,
    accuracy: 92,
    duration: 38,
    won: true,
    difficulty: 'medium' as const,
    date: '2026-12-07T18:20:00.000Z',
  },
  {
    id: 'h-seed-3',
    gameId: 'word-scramble' as GameId,
    score: 840,
    xp: 65,
    accuracy: 80,
    duration: 51,
    won: true,
    difficulty: 'easy' as const,
    date: '2026-12-06T12:15:00.000Z',
  },
];
