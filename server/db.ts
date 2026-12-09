import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { serverConfig } from './config.ts';
import { WORDS } from '../src/data/words.ts';
import { calculateLevel } from '../src/lib/logic.ts';
import { getTashkentWeekInfo } from '../src/lib/winter.ts';
import type {
  Achievement,
  CEFRLevel,
  DailyChallenge,
  Difficulty,
  GameId,
  LeaderboardEntry,
  SoundAssetConfig,
  WordItem,
} from '../src/types/index.ts';
import type { CourseId } from '../src/types/courses.ts';

export type AdminRole = 'owner' | 'admin' | 'moderator';

export interface DbUser {
  id: string;
  telegramId: string;
  username?: string;
  email?: string;
  passwordHash?: string;
  name: string;
  avatar: string;
  xp: number;
  level: CEFRLevel;
  streak: number;
  bestStreak: number;
  lastPlayDate: string;
  coins: number;
  dailyGoalMinutes: 10 | 20 | 30 | 45;
  todayMinutes: number;
  gamesPlayed: number;
  gamesWon: number;
  correctAnswers: number;
  totalAnswers: number;
  wordsMastered: number;
  lessonsCompleted: number;
  isBanned: boolean;
  banReason?: string;
  referredBy?: string;
  createdAt: string;
  lastActiveAt: string;
}

export interface DbAdminUser {
  id: string;
  name: string;
  telegramId?: string;
  role: AdminRole;
  passcodeHash?: string;
  createdAt: string;
}

export interface DbGameSession {
  id: string;
  userId: string;
  gameId: GameId;
  difficulty: Difficulty;
  isDailyBonus: boolean;
  startedAt: number;
  used: boolean;
}

export interface DbGameResult {
  id: string;
  userId: string;
  userName: string;
  gameId: GameId;
  difficulty: Difficulty;
  score: number;
  xpEarned: number;
  winterBonusXp: number;
  coinsEarned: number;
  correctCount: number;
  totalCount: number;
  accuracy: number;
  durationSec: number;
  won: boolean;
  idempotencyKey?: string;
  createdAt: string;
}

export interface DbWeeklyScore {
  weekStartKey: string;
  userId: string;
  xp: number;
  prevRank: number | null;
  winnerMarked: boolean;
  prizeSent: boolean;
  updatedAt: string;
}

export interface DbWord extends WordItem {
  status: 'published' | 'draft';
  wrongRatePct?: number;
  createdAt: string;
}

export interface DbSentence {
  id: string;
  en: string;
  uz: string;
  level: CEFRLevel;
  category: string;
  status: 'published' | 'draft';
  createdAt: string;
}

export interface DbAnnouncement {
  id: string;
  title: string;
  body: string;
  segment: 'all' | 'active7d' | 'inactive' | 'top50' | 'winter';
  status: 'draft' | 'sent' | 'scheduled';
  scheduledFor?: string;
  sentCount: number;
  failedCount: number;
  createdAt: string;
  sentAt?: string;
}

export interface DbAuditLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  detail: string;
  createdAt: string;
}

export interface DbTtsError {
  id: string;
  eventKey: string;
  text: string;
  error: string;
  createdAt: string;
}

export interface DbEventConfig {
  id: string;
  name: string;
  description: string;
  xpMultiplier: number;
  active: boolean;
  startsAt: string;
  endsAt: string;
}

export interface DbSettings {
  winterModeOverride: boolean | null;
  winterBonusPct: number;
  eventMultiplier: number;
  dailyBonusMultiplier: number;
  maintenanceMode: boolean;
  snowParticlesDefault: 'low' | 'medium' | 'high';
  maxSessionXpPerGame: number;
}

export interface DbCourseProgress {
  id: string;
  userId: string;
  courseId: CourseId;
  lessonId: string;
  watched: boolean;
  vocabKnown: string[];
  vocabUnknown: string[];
  updatedAt: string;
}

export interface DbCourseTestAttempt {
  id: string;
  userId: string;
  courseId: CourseId;
  lessonId: string;
  score: number;
  topicWrong: string[];
  vocabWrong: string[];
  createdAt: string;
}

export interface DbState {
  users: DbUser[];
  adminUsers: DbAdminUser[];
  gameSessions: DbGameSession[];
  gameResults: DbGameResult[];
  weeklyScores: DbWeeklyScore[];
  referrals: Array<{
    id: string;
    referrerId: string;
    referredId: string;
    coinsAwarded: number;
    createdAt: string;
  }>;
  words: DbWord[];
  sentences: DbSentence[];
  soundAssets: SoundAssetConfig[];
  announcements: DbAnnouncement[];
  challenges: DailyChallenge[];
  achievements: Achievement[];
  events: DbEventConfig[];
  settings: DbSettings;
  auditLogs: DbAuditLog[];
  ttsUsage: {
    monthKey: string;
    requestsCount: number;
    cacheHits: number;
    errorsCount: number;
  };
  ttsErrors: DbTtsError[];
  courseProgress: DbCourseProgress[];
  courseTestAttempts: DbCourseTestAttempt[];
}

const DB_FILE = path.join(serverConfig.dataDir, 'lingouz-db.json');

const DEFAULT_SOUND_ASSETS: SoundAssetConfig[] = [
  { key: 'correct', label: "To'g'ri javob", text: 'Barakalla!', voice: 'kamronbek', enabled: true, volume: 0.9 },
  { key: 'wrong', label: "Noto'g'ri javob", text: "Yana urinib ko'ring", voice: 'kamronbek', enabled: true, volume: 0.85 },
  { key: 'combo', label: 'Kombo seriya', text: 'Ajoyib!', voice: 'kamronbek', enabled: true, volume: 0.95 },
  { key: 'win', label: "O'yin g'alabasi", text: "Siz g'olibsiz!", voice: 'kamronbek', enabled: true, volume: 1.0 },
  { key: 'lose', label: 'Mag‘lubiyat / Dalda', text: 'Keyingi safar albatta yutasiz!', voice: 'kamronbek', enabled: true, volume: 0.9 },
  { key: 'levelUp', label: 'Yangi daraja', text: 'Yangi daraja!', voice: 'kamronbek', enabled: true, volume: 1.0 },
  { key: 'challengeComplete', label: 'Kunlik topshiriq', text: 'Kunlik maqsad bajarildi!', voice: 'kamronbek', enabled: true, volume: 0.95 },
  { key: 'rankUp', label: "Reytingda ko'tarilish", text: "Reytingda ko'tarildingiz!", voice: 'kamronbek', enabled: true, volume: 0.95 },
];

function createSeedState(): DbState {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const weekKey = getTashkentWeekInfo(now).weekStartKey;
  const monthKey = today.slice(0, 7);

  const seedUsers: DbUser[] = [
    {
      id: 'user-azizbek',
      telegramId: '100001',
      username: 'azizbek_uz',
      name: 'Azizbek',
      avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Azizbek&backgroundColor=2a2b35',
      xp: 1840,
      level: 'B1',
      streak: 12,
      bestStreak: 16,
      lastPlayDate: today,
      coins: 340,
      dailyGoalMinutes: 20,
      todayMinutes: 14,
      gamesPlayed: 42,
      gamesWon: 34,
      correctAnswers: 318,
      totalAnswers: 379,
      wordsMastered: 164,
      lessonsCompleted: 14,
      isBanned: false,
      createdAt: new Date(now.getTime() - 25 * 86400_000).toISOString(),
      lastActiveAt: now.toISOString(),
    },
    {
      id: 'lb-madina',
      telegramId: '100002',
      username: 'madina_en',
      name: 'Madina',
      avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Madina&backgroundColor=2a2b35',
      xp: 3820,
      level: 'C1',
      streak: 24,
      bestStreak: 24,
      lastPlayDate: today,
      coins: 610,
      dailyGoalMinutes: 30,
      todayMinutes: 28,
      gamesPlayed: 71,
      gamesWon: 63,
      correctAnswers: 612,
      totalAnswers: 680,
      wordsMastered: 310,
      lessonsCompleted: 22,
      isBanned: false,
      createdAt: new Date(now.getTime() - 40 * 86400_000).toISOString(),
      lastActiveAt: new Date(now.getTime() - 1800_000).toISOString(),
    },
    {
      id: 'lb-sardor',
      telegramId: '100003',
      username: 'sardor_pro',
      name: 'Sardor',
      avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Sardor&backgroundColor=2a2b35',
      xp: 2490,
      level: 'B2',
      streak: 15,
      bestStreak: 18,
      lastPlayDate: today,
      coins: 450,
      dailyGoalMinutes: 20,
      todayMinutes: 22,
      gamesPlayed: 56,
      gamesWon: 44,
      correctAnswers: 440,
      totalAnswers: 510,
      wordsMastered: 230,
      lessonsCompleted: 18,
      isBanned: false,
      createdAt: new Date(now.getTime() - 32 * 86400_000).toISOString(),
      lastActiveAt: new Date(now.getTime() - 3600_000).toISOString(),
    },
    {
      id: 'lb-nilufar',
      telegramId: '100004',
      username: 'nilufar_ielts',
      name: 'Nilufar',
      avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Nilufar&backgroundColor=2a2b35',
      xp: 2150,
      level: 'B2',
      streak: 11,
      bestStreak: 14,
      lastPlayDate: today,
      coins: 390,
      dailyGoalMinutes: 20,
      todayMinutes: 19,
      gamesPlayed: 48,
      gamesWon: 39,
      correctAnswers: 380,
      totalAnswers: 435,
      wordsMastered: 195,
      lessonsCompleted: 15,
      isBanned: false,
      createdAt: new Date(now.getTime() - 19 * 86400_000).toISOString(),
      lastActiveAt: new Date(now.getTime() - 7200_000).toISOString(),
    },
    {
      id: 'lb-jasur',
      telegramId: '100005',
      username: 'jasur_tash',
      name: 'Jasur',
      avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Jasur&backgroundColor=2a2b35',
      xp: 1210,
      level: 'B1',
      streak: 6,
      bestStreak: 9,
      lastPlayDate: today,
      coins: 210,
      dailyGoalMinutes: 10,
      todayMinutes: 10,
      gamesPlayed: 29,
      gamesWon: 21,
      correctAnswers: 210,
      totalAnswers: 265,
      wordsMastered: 112,
      lessonsCompleted: 9,
      isBanned: false,
      createdAt: new Date(now.getTime() - 12 * 86400_000).toISOString(),
      lastActiveAt: new Date(now.getTime() - 14400_000).toISOString(),
    },
    {
      id: 'lb-kamola',
      telegramId: '100006',
      username: 'kamola_study',
      name: 'Kamola',
      avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Kamola&backgroundColor=2a2b35',
      xp: 780,
      level: 'A2',
      streak: 4,
      bestStreak: 7,
      lastPlayDate: today,
      coins: 165,
      dailyGoalMinutes: 10,
      todayMinutes: 8,
      gamesPlayed: 19,
      gamesWon: 14,
      correctAnswers: 130,
      totalAnswers: 170,
      wordsMastered: 78,
      lessonsCompleted: 6,
      isBanned: false,
      createdAt: new Date(now.getTime() - 8 * 86400_000).toISOString(),
      lastActiveAt: new Date(now.getTime() - 28800_000).toISOString(),
    },
  ];

  const weeklyXpMap: Record<string, { xp: number; prevRank: number }> = {
    'lb-madina': { xp: 1420, prevRank: 1 },
    'lb-sardor': { xp: 1180, prevRank: 3 },
    'lb-nilufar': { xp: 940, prevRank: 2 },
    'user-azizbek': { xp: 820, prevRank: 5 },
    'lb-jasur': { xp: 690, prevRank: 4 },
    'lb-kamola': { xp: 510, prevRank: 6 },
  };

  const weeklyScores: DbWeeklyScore[] = seedUsers.map((u) => ({
    weekStartKey: weekKey,
    userId: u.id,
    xp: weeklyXpMap[u.id]?.xp ?? 200,
    prevRank: weeklyXpMap[u.id]?.prevRank ?? null,
    winnerMarked: false,
    prizeSent: false,
    updatedAt: u.lastActiveAt,
  }));

  const gameIds: GameId[] = [
    'memory-match',
    'speed-quiz',
    'listening-dictation',
    'word-scramble',
    'sentence-builder',
    'pronunciation-coach',
    'true-false-blitz',
  ];

  const sampleResults: DbGameResult[] = Array.from({ length: 28 }).map((_, i) => {
    const u = seedUsers[i % seedUsers.length];
    const gId = gameIds[i % gameIds.length];
    const dayOffset = Math.floor(i / 2);
    const createdAt = new Date(now.getTime() - dayOffset * 86400_000).toISOString();
    const score = 720 + ((i * 137) % 980);
    const xpEarned = 48 + ((i * 19) % 85);
    const accuracy = 72 + ((i * 7) % 28);
    return {
      id: `res-seed-${i + 1}`,
      userId: u.id,
      userName: u.name,
      gameId: gId,
      difficulty: i % 3 === 0 ? 'hard' : i % 2 === 0 ? 'medium' : 'easy',
      score,
      xpEarned,
      winterBonusXp: Math.max(4, Math.round(xpEarned * 0.1)),
      coinsEarned: 12,
      correctCount: 8 + (i % 4),
      totalCount: 10 + (i % 2),
      accuracy,
      durationSec: 42 + (i % 55),
      won: accuracy >= 70,
      createdAt,
    };
  });

  const dbWords: DbWord[] = WORDS.map((w, idx) => ({
    ...w,
    status: 'published',
    wrongRatePct: 12 + ((idx * 7) % 34),
    createdAt: new Date(now.getTime() - 30 * 86400_000).toISOString(),
  }));

  const dbSentences: DbSentence[] = [
    {
      id: 'sent-1',
      en: 'She has lived in Samarkand for five years.',
      uz: 'U besh yildan beri Samarqandda yashaydi.',
      level: 'B1',
      category: 'Grammatika',
      status: 'published',
      createdAt: now.toISOString(),
    },
    {
      id: 'sent-2',
      en: 'Learning English opens global career opportunities.',
      uz: 'Ingliz tilini o‘rganish xalqaro karyera imkoniyatlarini ochadi.',
      level: 'B2',
      category: 'Karyera',
      status: 'published',
      createdAt: now.toISOString(),
    },
    {
      id: 'sent-3',
      en: 'Snowflakes fall softly over the quiet winter evening.',
      uz: 'Qishki sokin oqshomda qor uchqunlari mayin yog‘moqda.',
      level: 'B1',
      category: 'Qish',
      status: 'published',
      createdAt: now.toISOString(),
    },
  ];

  return {
    users: seedUsers,
    adminUsers: [],
    gameSessions: [],
    gameResults: sampleResults,
    weeklyScores,
    referrals: [],
    words: dbWords,
    sentences: dbSentences,
    soundAssets: DEFAULT_SOUND_ASSETS,
    announcements: [
      {
        id: 'ann-winter',
        title: "Qishki o'rganish mavsumi boshlandi! ❄️",
        body: "Barcha o'yinlarda +10% qishki XP bonusi faol. Haftalik reytingda kuchli uchlikka kiring!",
        segment: 'all',
        status: 'sent',
        sentCount: seedUsers.length,
        failedCount: 0,
        createdAt: new Date(now.getTime() - 2 * 86400_000).toISOString(),
        sentAt: new Date(now.getTime() - 2 * 86400_000).toISOString(),
      },
    ],
    challenges: [
      {
        id: 'ch-words',
        title: '10 ta yangi so‘z o‘rganing',
        type: 'learn_words',
        progress: 6,
        target: 10,
        xpReward: 50,
        claimed: false,
      },
      {
        id: 'ch-games',
        title: '2 ta o‘yin o‘ynang',
        type: 'play_game',
        progress: 1,
        target: 2,
        xpReward: 40,
        claimed: false,
      },
      {
        id: 'ch-pron',
        title: 'Talaffuz mashqini bajaring',
        type: 'pronunciation',
        progress: 0,
        target: 1,
        xpReward: 60,
        claimed: false,
      },
    ],
    achievements: [
      { id: 'ach-first-win', title: 'Birinchi g‘alaba', description: 'Istalgan o‘yinda ilk marta g‘alaba qozoning', emoji: '🎉', unlocked: true, unlockedAt: today },
      { id: 'ach-10-games', title: 'Faol o‘yinchi', description: '10 ta o‘yinni yakunlang', emoji: '🎮', unlocked: true, unlockedAt: today },
      { id: 'ach-7-streak', title: '7 kunlik seriya', description: 'Ketma-ket 7 kun mashq qiling', emoji: '🔥', unlocked: true, unlockedAt: today },
      { id: 'ach-100-words', title: 'Lug‘at ustasi', description: '100 ta so‘zni to‘liq o‘zlashtiring', emoji: '📚', unlocked: true, unlockedAt: today },
      { id: 'ach-perfect', title: 'Mukammal natija', description: 'Bir o‘yinda 100% aniqlik ko‘rsating', emoji: '🎯', unlocked: false, unlockedAt: null },
      { id: 'ach-lightning', title: 'Tezkor zehn', description: 'Tezkor viktorinada 1200+ ball to‘plang', emoji: '⚡', unlocked: false, unlockedAt: null },
      { id: 'ach-speaker', title: 'Ravon talaffuz', description: 'Talaffuz murabbiyida 3 marta yuting', emoji: '🎙️', unlocked: false, unlockedAt: null },
      { id: 'ach-master', title: 'C1 Cho‘qqisi', description: 'C1 darajasiga ko‘tariling', emoji: '👑', unlocked: false, unlockedAt: null },
    ],
    events: [
      {
        id: 'evt-newyear',
        name: 'Yangi yil 2x XP festivali 🎄',
        description: '31-dekabr va 1-yanvarda barcha mashqlar uchun ikki baravar XP',
        xpMultiplier: 2,
        active: false,
        startsAt: `${now.getFullYear()}-12-31T00:00:00+05:00`,
        endsAt: `${now.getFullYear() + 1}-01-01T23:59:59+05:00`,
      },
    ],
    settings: {
      winterModeOverride: null,
      winterBonusPct: 10,
      eventMultiplier: 1,
      dailyBonusMultiplier: 2,
      maintenanceMode: false,
      snowParticlesDefault: 'medium',
      maxSessionXpPerGame: 1500,
    },
    auditLogs: [
      {
        id: 'audit-seed-1',
        actorId: 'system',
        actorName: 'Tizim',
        action: 'SEED_INIT',
        targetType: 'system',
        targetId: 'lingouz',
        detail: "Boshlang'ich demo ma'lumotlar yaratildi",
        createdAt: now.toISOString(),
      },
    ],
    ttsUsage: {
      monthKey,
      requestsCount: 14,
      cacheHits: 11,
      errorsCount: 0,
    },
    ttsErrors: [],
    courseProgress: [],
    courseTestAttempts: [],
  };
}

class LocalDb {
  private state: DbState;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    fs.mkdirSync(serverConfig.dataDir, { recursive: true });
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        this.state = JSON.parse(raw) as DbState;
        if (!this.state.soundAssets || this.state.soundAssets.length === 0) {
          this.state.soundAssets = DEFAULT_SOUND_ASSETS;
        }
        if (!Array.isArray(this.state.courseProgress)) {
          this.state.courseProgress = [];
        }
        if (!Array.isArray(this.state.courseTestAttempts)) {
          this.state.courseTestAttempts = [];
        }
      } catch {
        this.state = createSeedState();
        this.saveSync();
      }
    } else {
      this.state = createSeedState();
      this.saveSync();
    }
  }

  public getState(): DbState {
    return this.state;
  }

  public save(): void {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.saveSync(), 180);
  }

  public saveSync(): void {
    try {
      fs.mkdirSync(serverConfig.dataDir, { recursive: true });
      const tmp = `${DB_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(tmp, DB_FILE);
    } catch {
      // Ignore transient FS issues in read-only edge envs
    }
  }

  public addAudit(actorId: string, actorName: string, action: string, targetType: string, targetId: string, detail: string): void {
    this.state.auditLogs.unshift({
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actorId,
      actorName,
      action,
      targetType,
      targetId,
      detail,
      createdAt: new Date().toISOString(),
    });
    this.state.auditLogs = this.state.auditLogs.slice(0, 300);
    this.save();
  }
}

export const db = new LocalDb();

export function computeLeaderboardRanks(
  scores: DbWeeklyScore[],
  users: DbUser[],
  weekStartKey: string,
  currentUserId?: string,
  limit = 50
): { entries: LeaderboardEntry[]; userRank: number; xpToNextRank: number } {
  const userMap = new Map<string, DbUser>();
  for (const u of users) {
    if (!u.isBanned) userMap.set(u.id, u);
  }

  const weekEntries = scores
    .filter((s) => s.weekStartKey === weekStartKey && userMap.has(s.userId))
    .sort((a, b) => {
      if (b.xp !== a.xp) return b.xp - a.xp;
      const ua = userMap.get(a.userId)!;
      const ub = userMap.get(b.userId)!;
      if (ub.xp !== ua.xp) return ub.xp - ua.xp;
      return a.updatedAt.localeCompare(b.updatedAt);
    });

  const allEntries: LeaderboardEntry[] = weekEntries.map((s, idx) => {
    const u = userMap.get(s.userId)!;
    const rank = idx + 1;
    const rankChange = s.prevRank ? s.prevRank - rank : 0;
    return {
      id: u.id,
      name: u.name,
      avatar: u.avatar,
      weeklyXp: s.xp,
      totalXp: u.xp,
      level: calculateLevel(u.xp).level,
      rank,
      rankChange,
      isUser: currentUserId ? u.id === currentUserId : false,
    };
  });

  const userIdx = currentUserId ? allEntries.findIndex((e) => e.id === currentUserId) : -1;
  const userRank = userIdx >= 0 ? allEntries[userIdx].rank! : allEntries.length + 1;
  const above = userIdx > 0 ? allEntries[userIdx - 1] : null;
  const current = userIdx >= 0 ? allEntries[userIdx] : null;
  const xpToNextRank = above && current ? Math.max(1, above.weeklyXp - current.weeklyXp) : 0;

  return {
    entries: allEntries.slice(0, limit),
    userRank,
    xpToNextRank,
  };
}

export function resolveUserAdminRole(
  state: DbState,
  user: Pick<DbUser, 'id' | 'telegramId'>
): AdminRole | null {
  if (
    (user.telegramId && serverConfig.adminTelegramIds.includes(user.telegramId)) ||
    serverConfig.adminTelegramIds.includes(user.id)
  ) {
    return 'owner';
  }
  const matched = state.adminUsers.find(
    (a) =>
      (a.telegramId && (a.telegramId === user.telegramId || a.telegramId === user.id)) ||
      a.id === user.id
  );
  return matched ? matched.role : null;
}

