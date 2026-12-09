import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { soundManager } from '../lib/soundManager';
import { useLingoStore } from './useLingoStore';
import type {
  CourseId,
  CourseLessonProgressRecord,
  CourseTestAttemptRecord,
} from '../types/courses';

interface CourseState {
  ownerId: string | null;
  progressByKey: Record<string, CourseLessonProgressRecord>;
  attempts: CourseTestAttemptRecord[];
  syncing: boolean;

  syncFromServer: (token: string, userId: string) => Promise<void>;
  clearForUserSwitch: (userId: string) => void;

  setWatched: (
    courseId: CourseId,
    lessonId: string,
    watched: boolean
  ) => Promise<void>;
  saveVocabLists: (
    courseId: CourseId,
    lessonId: string,
    vocabKnown: string[],
    vocabUnknown: string[]
  ) => Promise<void>;
  submitTestAttempt: (payload: {
    courseId: CourseId;
    lessonId: string;
    score: number;
    topicWrong: string[];
    vocabWrong: string[];
  }) => Promise<void>;

  registerWithEmail: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  loginWithEmail: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

function makeKey(courseId: CourseId, lessonId: string): string {
  return `${courseId}:${lessonId}`;
}

export const useCourseStore = create<CourseState>()(
  persist(
    (set, get) => ({
      ownerId: null,
      progressByKey: {},
      attempts: [],
      syncing: false,

      clearForUserSwitch: (userId) => {
        if (get().ownerId !== userId) {
          set({ ownerId: userId, progressByKey: {}, attempts: [] });
        }
      },

      syncFromServer: async (token, userId) => {
        if (!token) return;
        set({ syncing: true });
        try {
          const res = await fetch('/api/courses/state', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok) {
            set({ syncing: false });
            return;
          }
          const data = (await res.json()) as {
            progress?: CourseLessonProgressRecord[];
            attempts?: CourseTestAttemptRecord[];
          };
          const map: Record<string, CourseLessonProgressRecord> = {};
          for (const item of data.progress || []) {
            map[makeKey(item.courseId, item.lessonId)] = item;
          }
          set({
            ownerId: userId,
            progressByKey: map,
            attempts: data.attempts || [],
            syncing: false,
          });
        } catch {
          set({ syncing: false });
        }
      },

      setWatched: async (courseId, lessonId, watched) => {
        const key = makeKey(courseId, lessonId);
        const existing = get().progressByKey[key];
        const next: CourseLessonProgressRecord = {
          courseId,
          lessonId,
          watched,
          vocabKnown: existing?.vocabKnown || [],
          vocabUnknown: existing?.vocabUnknown || [],
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({
          progressByKey: { ...state.progressByKey, [key]: next },
        }));

        const token = useLingoStore.getState().serverMeta.token;
        if (!token) return;
        try {
          await fetch('/api/courses/progress', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ courseId, lessonId, watched }),
          });
        } catch {
          // keep optimistic local state
        }
      },

      saveVocabLists: async (courseId, lessonId, vocabKnown, vocabUnknown) => {
        const key = makeKey(courseId, lessonId);
        const existing = get().progressByKey[key];
        const next: CourseLessonProgressRecord = {
          courseId,
          lessonId,
          watched: existing?.watched || false,
          vocabKnown,
          vocabUnknown,
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({
          progressByKey: { ...state.progressByKey, [key]: next },
        }));

        const token = useLingoStore.getState().serverMeta.token;
        if (!token) return;
        try {
          await fetch('/api/courses/progress', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              courseId,
              lessonId,
              vocabKnown,
              vocabUnknown,
            }),
          });
        } catch {
          // keep optimistic local state
        }
      },

      submitTestAttempt: async (payload) => {
        const now = new Date().toISOString();
        const attempt: CourseTestAttemptRecord = {
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          courseId: payload.courseId,
          lessonId: payload.lessonId,
          score: payload.score,
          topicWrong: payload.topicWrong,
          vocabWrong: payload.vocabWrong,
          createdAt: now,
        };
        const key = makeKey(payload.courseId, payload.lessonId);
        const existing = get().progressByKey[key];

        set((state) => ({
          attempts: [attempt, ...state.attempts],
          progressByKey: {
            ...state.progressByKey,
            [key]: {
              courseId: payload.courseId,
              lessonId: payload.lessonId,
              watched: true,
              vocabKnown: existing?.vocabKnown || [],
              vocabUnknown: existing?.vocabUnknown || [],
              updatedAt: now,
            },
          },
        }));

        const token = useLingoStore.getState().serverMeta.token;
        if (!token) return;
        try {
          await fetch('/api/courses/attempt', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
          });
          // Sync updated XP / lessonsCompleted from backend
          const meRes = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (meRes.ok) {
            const me = await meRes.json();
            if (me?.user || me?.stats) {
              useLingoStore.getState().applyServerGameSync({
                user: me.user,
                stats: me.stats,
              });
            }
          }
        } catch {
          // keep local attempt
        }
      },

      registerWithEmail: async (name, email, password) => {
        try {
          const res = await fetch('/api/auth/email/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password }),
          });
          const data = await res.json();
          if (!res.ok) {
            return { ok: false, error: data?.error || "Ro'yxatdan o'tishda xatolik" };
          }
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
          await get().syncFromServer(data.token, data.user.id);
          return { ok: true };
        } catch {
          return { ok: false, error: 'Server bilan aloqa uzildi' };
        }
      },

      loginWithEmail: async (email, password) => {
        try {
          const res = await fetch('/api/auth/email/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
          });
          const data = await res.json();
          if (!res.ok) {
            return { ok: false, error: data?.error || "Kirishda xatolik" };
          }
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
          await get().syncFromServer(data.token, data.user.id);
          return { ok: true };
        } catch {
          return { ok: false, error: 'Server bilan aloqa uzildi' };
        }
      },
    }),
    {
      name: 'lingo-courses-store',
      version: 2,
      migrate: (persisted, version) => {
        if (version < 2) {
          return { ownerId: null, progressByKey: {}, attempts: [] } as unknown as CourseState;
        }
        return persisted as CourseState;
      },
      partialize: (state) => ({
        ownerId: state.ownerId,
        progressByKey: state.progressByKey,
        attempts: state.attempts,
      }),
    }
  )
);
