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
import type {
  MemoryDifficulty,
  MemoryGameId,
  MemoryGameMeta,
  MemoryLesson,
  MemoryResultItem,
} from '../src/types/memory.ts';
import {
  INITIAL_MEMORY_GAMES,
  INITIAL_MEMORY_LESSONS,
} from '../src/data/memorySeed.ts';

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
  imageUrl?: string;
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
  imageUrl?: string;
  segment: 'all' | 'active7d' | 'inactive' | 'top50' | 'winter';
  status: 'draft' | 'sent' | 'scheduled';
  scheduledFor?: string;
  sentCount: number;
  failedCount: number;
  createdAt: string;
  sentAt?: string;
}

export interface DbMusicTrack {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  coverImageUrl?: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  enabled: boolean;
  createdAt: string;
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

export interface DbMemorySession {
  id: string;
  userId: string;
  gameId: MemoryGameId;
  difficulty: MemoryDifficulty;
  startedAt: number;
  used: boolean;
}

export interface DbMemoryResult extends MemoryResultItem {
  idempotencyKey?: string;
}

export interface DbMemoryUserStat {
  userId: string;
  streak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  completedLessonIds: string[];
  lessonScores: Record<string, number>;
  adaptiveDifficulty: Record<MemoryGameId, MemoryDifficulty>;
  updatedAt: string;
}

export interface DbBotUser {
  telegramId: string;
  username?: string;
  firstName: string;
  lastName?: string;
  photoUrl?: string;
  joinedAt: string;
  lastSeenAt: string;
}

export interface DbState {
  users: DbUser[];
  botUsers: DbBotUser[];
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
  musicTracks: DbMusicTrack[];
  courseProgress: DbCourseProgress[];
  courseTestAttempts: DbCourseTestAttempt[];
  gameImages: Record<string, string>;
  memoryGames: MemoryGameMeta[];
  memoryLessons: MemoryLesson[];
  memoryResults: DbMemoryResult[];
  memorySessions: DbMemorySession[];
  memoryStats: DbMemoryUserStat[];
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
      id: 'user-guest',
      telegramId: '100001',
      username: 'talaba',
      name: 'Talaba',
      avatar: '/avatars/avatar-aziz.jpg',
      xp: 0,
      level: 'A1',
      streak: 0,
      bestStreak: 0,
      lastPlayDate: today,
      coins: 0,
      dailyGoalMinutes: 20,
      todayMinutes: 0,
      gamesPlayed: 0,
      gamesWon: 0,
      correctAnswers: 0,
      totalAnswers: 0,
      wordsMastered: 0,
      lessonsCompleted: 0,
      isBanned: false,
      createdAt: now.toISOString(),
      lastActiveAt: now.toISOString(),
    },
  ];

  const weeklyScores: DbWeeklyScore[] = seedUsers.map((u) => ({
    weekStartKey: weekKey,
    userId: u.id,
    xp: 0,
    prevRank: null,
    winnerMarked: false,
    prizeSent: false,
    updatedAt: u.lastActiveAt,
  }));

  const dbWords: DbWord[] = WORDS.map((w) => ({
    ...w,
    status: 'published',
    wrongRatePct: 0,
    createdAt: now.toISOString(),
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
    botUsers: [],
    adminUsers: [],
    gameSessions: [],
    gameResults: [],
    weeklyScores,
    referrals: [],
    words: dbWords,
    sentences: dbSentences,
    soundAssets: DEFAULT_SOUND_ASSETS,
    announcements: [],
    challenges: [
      {
        id: 'ch-words',
        title: '10 ta yangi so‘z o‘rganing',
        type: 'learn_words',
        progress: 0,
        target: 10,
        xpReward: 50,
        claimed: false,
      },
      {
        id: 'ch-games',
        title: '2 ta o‘yin o‘ynang',
        type: 'play_game',
        progress: 0,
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
      { id: 'ach-first-win', title: 'Birinchi g‘alaba', description: 'Istalgan o‘yinda ilk marta g‘alaba qozoning', emoji: '🎉', unlocked: false, unlockedAt: null },
      { id: 'ach-10-games', title: 'Faol o‘yinchi', description: '10 ta o‘yinni yakunlang', emoji: '🎮', unlocked: false, unlockedAt: null },
      { id: 'ach-7-streak', title: '7 kunlik seriya', description: 'Ketma-ket 7 kun mashq qiling', emoji: '🔥', unlocked: false, unlockedAt: null },
      { id: 'ach-100-words', title: 'Lug‘at ustasi', description: '100 ta so‘zni to‘liq o‘zlashtiring', emoji: '📚', unlocked: false, unlockedAt: null },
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
    auditLogs: [],
    ttsUsage: {
      monthKey,
      requestsCount: 0,
      cacheHits: 0,
      errorsCount: 0,
    },
    ttsErrors: [],
    musicTracks: [],
    courseProgress: [],
    courseTestAttempts: [],
    gameImages: {},
    memoryGames: INITIAL_MEMORY_GAMES.map((g) => ({ ...g })),
    memoryLessons: INITIAL_MEMORY_LESSONS.map((l) => ({ ...l })),
    memoryResults: [],
    memorySessions: [],
    memoryStats: [],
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
        if (!Array.isArray(this.state.musicTracks)) {
          this.state.musicTracks = [];
        }
        if (!Array.isArray(this.state.courseProgress)) {
          this.state.courseProgress = [];
        }
        if (!Array.isArray(this.state.courseTestAttempts)) {
          this.state.courseTestAttempts = [];
        }
        if (!this.state.gameImages || typeof this.state.gameImages !== 'object') {
          this.state.gameImages = {};
        }
        if (!Array.isArray(this.state.memoryGames) || this.state.memoryGames.length === 0) {
          this.state.memoryGames = INITIAL_MEMORY_GAMES.map((g) => ({ ...g }));
        }
        if (!Array.isArray(this.state.memoryLessons) || this.state.memoryLessons.length === 0) {
          this.state.memoryLessons = INITIAL_MEMORY_LESSONS.map((l) => ({ ...l }));
        }
        if (!Array.isArray(this.state.memoryResults)) {
          this.state.memoryResults = [];
        }
        if (!Array.isArray(this.state.memorySessions)) {
          this.state.memorySessions = [];
        }
        if (!Array.isArray(this.state.memoryStats)) {
          this.state.memoryStats = [];
        }
        if (!Array.isArray(this.state.botUsers)) {
          this.state.botUsers = [];
        }
        const portraits = [
          '/avatars/avatar-aziz.jpg',
          '/avatars/avatar-madina.jpg',
          '/avatars/avatar-jasur.jpg',
          '/avatars/avatar-sevara.jpg',
        ];
        this.state.users.forEach((u, idx) => {
          if (!u.avatar || u.avatar.includes('dicebear.com') || u.avatar.startsWith('/src/assets/')) {
            u.avatar = portraits[idx % portraits.length];
          }
        });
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
  _state: DbState,
  _user: Pick<DbUser, 'id' | 'telegramId'>
): AdminRole | null {
  return null;
}

