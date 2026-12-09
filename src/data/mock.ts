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

export const AVATAR_AZIZ = '/avatars/avatar-aziz.jpg';
export const AVATAR_MADINA = '/avatars/avatar-madina.jpg';
export const AVATAR_JASUR = '/avatars/avatar-jasur.jpg';
export const AVATAR_SEVARA = '/avatars/avatar-sevara.jpg';

export const PRESET_AVATARS = [
  { id: 'aziz', label: 'Aziz', url: AVATAR_AZIZ },
  { id: 'madina', label: 'Madina', url: AVATAR_MADINA },
  { id: 'jasur', label: 'Jasur', url: AVATAR_JASUR },
  { id: 'sevara', label: 'Sevara', url: AVATAR_SEVARA },
] as const;

export const INITIAL_USER: UserProfile = {
  name: 'Talaba',
  avatar: AVATAR_AZIZ,
  xp: 0,
  level: 'A1',
  streak: 0,
  lastPlayDate: getTodayDateString(),
  coins: 0,
  dailyGoalMinutes: 20,
  todayMinutes: 0,
};

export const INITIAL_STATS: UserStats = {
  totalXp: 0,
  wordsMastered: 0,
  lessonsCompleted: 0,
  gamesPlayed: 0,
  gamesWon: 0,
  correctAnswers: 0,
  totalAnswers: 0,
  accuracy: 0,
  bestStreak: 0,
};

export const INITIAL_GAME_STATS: Record<GameId, GameStat> = {
  'memory-match': { played: 0, won: 0, highScore: 0, bestTime: null, totalXp: 0, lastPlayed: null },
  'speed-quiz': { played: 0, won: 0, highScore: 0, bestTime: null, totalXp: 0, lastPlayed: null },
  'listening-dictation': { played: 0, won: 0, highScore: 0, bestTime: null, totalXp: 0, lastPlayed: null },
  'word-scramble': { played: 0, won: 0, highScore: 0, bestTime: null, totalXp: 0, lastPlayed: null },
  'sentence-builder': { played: 0, won: 0, highScore: 0, bestTime: null, totalXp: 0, lastPlayed: null },
  'pronunciation-coach': { played: 0, won: 0, highScore: 0, bestTime: null, totalXp: 0, lastPlayed: null },
  'true-false-blitz': { played: 0, won: 0, highScore: 0, bestTime: null, totalXp: 0, lastPlayed: null },
};

export const INITIAL_DAILY_CHALLENGES: DailyChallenge[] = [
  {
    id: 'ch-words',
    title: "10 ta yangi so'z o'rgan",
    type: 'learn_words',
    target: 10,
    progress: 0,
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
  { id: 'ach-first-win', title: "Birinchi g'alaba", description: "Birinchi o'yinda 60%+ aniqlik bilan yuting", emoji: '🥇', unlocked: false, unlockedAt: null },
  { id: 'ach-10-games', title: "10 ta o'yin", description: "Jami 10 ta o'yin yakunlang", emoji: '🎮', unlocked: false, unlockedAt: null },
  { id: 'ach-7-streak', title: '7 kunlik streak', description: 'Ketma-ket 7 kun faol bo‘ling', emoji: '🔥', unlocked: false, unlockedAt: null },
  { id: 'ach-100-words', title: "100 so'z", description: "100 ta so'zni to'liq o'zlashtiring", emoji: '📚', unlocked: false, unlockedAt: null },
  { id: 'ach-perfect', title: "Mukammal o'yin", description: "Biror o'yinda 100% aniqlik qayd eting", emoji: '💯', unlocked: false, unlockedAt: null },
  { id: 'ach-lightning', title: 'Tezkor chaqmoq', description: 'Tezkor testda 1200+ ball to‘plang', emoji: '⚡', unlocked: false, unlockedAt: null },
  { id: 'ach-speaker', title: 'Ravon talaffuz', description: 'Talaffuz mashqida 3 marta yuting', emoji: '🎤', unlocked: false, unlockedAt: null },
  { id: 'ach-master', title: 'C1 Cho‘qqisi', description: 'B2 darajasini yakunlab C1 ga chiqing', emoji: '👑', unlocked: false, unlockedAt: null },
];

export const INITIAL_WEEKLY_ACTIVITY: WeeklyDay[] = [
  { day: 'Du', dayIndex: 0, minutes: 0 },
  { day: 'Se', dayIndex: 1, minutes: 0 },
  { day: 'Ch', dayIndex: 2, minutes: 0 },
  { day: 'Pa', dayIndex: 3, minutes: 0 },
  { day: 'Ju', dayIndex: 4, minutes: 0 },
  { day: 'Sh', dayIndex: 5, minutes: 0 },
  { day: 'Ya', dayIndex: 6, minutes: 0 },
];

export const INITIAL_LEADERBOARD: LeaderboardEntry[] = [
  { id: 'u-self', name: 'Talaba', avatar: AVATAR_AZIZ, weeklyXp: 0, level: 'A1', isUser: true },
];

export const INITIAL_LESSONS: LessonItem[] = [
  {
    id: 'lesson-present-perfect',
    title: 'Present Perfect Tense',
    subtitle: 'Tajriba va hozirgi natija haqida gapirish',
    emoji: '⏳',
    level: 'B1',
    progress: 0,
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
    progress: 0,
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
    progress: 0,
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
    progress: 0,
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
    progress: 0,
    durationMin: 16,
    topics: ['Break the ice', 'Go the extra mile', 'Read between the lines'],
    practiceWords: ['w096', 'w097', 'w126', 'w134'],
    grammarTip: "Idiomalar so'zma-so'z tarjima qilinmaydi; ularni vaziyat bilan birga eslab qoling.",
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];

export const INITIAL_METRIC_HISTORY: MetricHistoryPoint[] = Array.from({ length: 14 }, (_, idx) => ({
  day: `${idx + 1}-kun`,
  xp: 0,
  words: 0,
  lessons: 0,
  accuracy: 0,
}));

export const INITIAL_GAME_HISTORY = [];
