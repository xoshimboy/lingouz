import { soundManager } from './soundManager';
import { useLingoStore } from '../store/useLingoStore';
import type { TelegramMiniAppUser } from './telegram';
import type { Difficulty, GameId, LeaderboardEntry, SoundAssetConfig } from '../types';
import type {
  MemoryDifficulty,
  MemoryGameId,
  MemoryGameMeta,
  MemoryLesson,
  MemoryResultItem,
  MemoryStatsSummary,
} from '../types/memory';

export interface StartSessionResponse {
  sessionToken: string;
  sessionId: string;
}

export async function authenticateMiniApp(
  initData: string,
  referralCode: string | null,
  telegramUser: TelegramMiniAppUser | null = null
): Promise<string | null> {
  try {
    const res = await fetch('/api/auth/telegram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        initData || telegramUser
          ? { initData: initData || undefined, telegramUser: telegramUser || undefined, referralCode }
          : { devGuest: true, referralCode }
      ),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.token || !data?.user) return null;

    soundManager.setAuthToken(data.token);
    useLingoStore.getState().applyServerAuth({
      token: data.token,
      user: data.user,
      stats: data.stats,
      leaderboard: data.leaderboard,
      userRank: data.userRank,
      xpToNextRank: data.xpToNextRank,
      winterBonusPct: data.settings?.winterBonusPct,
      eventMultiplier: data.settings?.eventMultiplier,
      winterModeOverride: data.settings?.winterModeOverride,
    });
    return data.token as string;
  } catch {
    return null;
  }
}

export async function fetchSoundConfig(): Promise<void> {
  try {
    const res = await fetch('/api/tts/assets');
    if (!res.ok) return;
    const data = (await res.json()) as { assets?: SoundAssetConfig[] };
    if (Array.isArray(data.assets)) {
      soundManager.setAssetConfigs(data.assets);
      useLingoStore.getState().setSoundAssets(data.assets);
    }
  } catch {
    // Offline fallback
  }
}

export async function fetchGameImages(): Promise<void> {
  try {
    const res = await fetch('/api/games/images');
    if (!res.ok) return;
    const data = (await res.json()) as { gameImages?: Partial<Record<GameId, string>> };
    if (data?.gameImages && typeof data.gameImages === 'object') {
      useLingoStore.getState().setGameImages(data.gameImages);
    }
  } catch {
    // Offline fallback
  }
}

export async function startGameSession(
  token: string | null,
  payload: { gameId: GameId; difficulty: Difficulty; isDailyBonus: boolean }
): Promise<StartSessionResponse | null> {
  if (!token) return null;
  try {
    const res = await fetch('/api/games/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return (await res.json()) as StartSessionResponse;
  } catch {
    return null;
  }
}

export async function finishGameSession(
  token: string | null,
  payload: {
    sessionToken: string;
    gameId: GameId;
    difficulty: Difficulty;
    isDailyBonus: boolean;
    score: number;
    correctCount: number;
    totalCount: number;
    heartsLeft: number;
    durationSec: number;
    wordOutcomes: Array<{ wordId: string; correct: boolean }>;
    idempotencyKey: string;
  }
): Promise<void> {
  if (!token) return;
  try {
    const res = await fetch('/api/games/finish', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data?.user || data?.leaderboard) {
      useLingoStore.getState().applyServerGameSync({
        user: data.user,
        stats: data.stats,
        leaderboard: data.leaderboard,
        userRank: data.userRank,
        xpToNextRank: data.xpToNextRank,
      });
    }
  } catch {
    // Keep optimistic local score when offline
  }
}

export function connectMiniAppWebSocket(token: string | null): () => void {
  if (typeof window === 'undefined' || !token) return () => {};
  let ws: WebSocket | null = null;
  let closedByCaller = false;
  let retryTimer: number | null = null;

  const connect = () => {
    if (closedByCaller) return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;
    try {
      ws = new WebSocket(url);
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(String(evt.data));
          if (msg?.type === 'leaderboard:update' && Array.isArray(msg.entries)) {
            const state = useLingoStore.getState();
            const entries = (msg.entries as LeaderboardEntry[]).map((entry) => ({
              ...entry,
              isUser:
                entry.id === state.user.id ||
                (Boolean(state.user.telegramId) &&
                  entry.id === `tg-${state.user.telegramId}`),
            }));
            const userIdx = entries.findIndex((e) => e.isUser);
            const userRank = userIdx >= 0 ? entries[userIdx].rank : state.serverMeta.userRank;
            const above = userIdx > 0 ? entries[userIdx - 1] : null;
            const current = userIdx >= 0 ? entries[userIdx] : null;
            const xpToNextRank =
              above && current ? Math.max(1, above.weeklyXp - current.weeklyXp) : 0;
            state.setLeaderboardLive(entries, userRank, xpToNextRank);
          } else if (msg?.type === 'tts:assets' && Array.isArray(msg.assets)) {
            soundManager.setAssetConfigs(msg.assets);
            useLingoStore.getState().setSoundAssets(msg.assets);
          } else if (msg?.type === 'games:images' && msg.gameImages && typeof msg.gameImages === 'object') {
            useLingoStore.getState().setGameImages(msg.gameImages as Partial<Record<GameId, string>>);
          } else if (msg?.type === 'memory:catalog') {
            void fetchMemoryOverview(useLingoStore.getState().serverMeta.token);
          }
        } catch {
          // Ignore malformed message
        }
      };
      ws.onclose = () => {
        if (!closedByCaller) {
          retryTimer = window.setTimeout(connect, 4500);
        }
      };
      ws.onerror = () => {
        // Handled silently on close
      };
    } catch {
      // Ignore WS failure
    }
  };

  connect();

  return () => {
    closedByCaller = true;
    if (retryTimer !== null) clearTimeout(retryTimer);
    try {
      ws?.close();
    } catch {
      // ignore
    }
  };
}

export async function fetchMemoryOverview(token: string | null): Promise<void> {
  try {
    const res = await fetch('/api/memory/overview', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const data = (await res.json()) as {
      games?: MemoryGameMeta[];
      lessons?: MemoryLesson[];
      stats?: MemoryStatsSummary;
      recentResults?: MemoryResultItem[];
    };
    useLingoStore.getState().setMemoryOverview({
      games: data.games,
      lessons: data.lessons,
      stats: data.stats,
      recentResults: data.recentResults,
    });
  } catch {
    // Offline fallback
  }
}

export async function startMemorySession(
  token: string | null,
  payload: { gameId: MemoryGameId; difficulty: MemoryDifficulty }
): Promise<string | null> {
  if (!token) return null;
  try {
    const res = await fetch('/api/memory/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { sessionToken?: string };
    return data.sessionToken || null;
  } catch {
    return null;
  }
}

export async function finishMemorySession(
  token: string | null,
  payload: {
    sessionToken?: string | null;
    gameId: MemoryGameId;
    difficulty: MemoryDifficulty;
    correctCount: number;
    totalCount: number;
    heartsLeft: number;
    durationSec: number;
    stageReached: number;
    avgReactionMs?: number;
    score?: number;
    idempotencyKey: string;
  }
): Promise<{ result?: MemoryResultItem; stats?: MemoryStatsSummary } | null> {
  if (!token) return null;
  try {
    const res = await fetch('/api/memory/finish', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...payload,
        sessionToken: payload.sessionToken || undefined,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    useLingoStore.getState().applyMemoryServerFinish({
      result: data.result,
      stats: data.stats,
      recentResults: data.recentResults,
      user: data.user,
    });
    return { result: data.result, stats: data.stats };
  } catch {
    return null;
  }
}

export async function submitMemoryLessonQuiz(
  token: string | null,
  lessonId: string,
  answers: number[]
): Promise<{
  passed: boolean;
  correctCount: number;
  totalCount: number;
  scorePct: number;
  xpAwarded: number;
} | null> {
  if (!token) return null;
  try {
    const res = await fetch(`/api/memory/lessons/${encodeURIComponent(lessonId)}/complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ answers }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    useLingoStore.getState().applyMemoryServerFinish({
      stats: data.stats,
      recentResults: data.recentResults,
      user: data.user,
    });
    return data;
  } catch {
    return null;
  }
}
