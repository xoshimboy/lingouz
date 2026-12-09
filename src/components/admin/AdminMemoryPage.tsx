import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  BookOpen,
  Brain,
  Check,
  Edit3,
  Gamepad2,
  ImagePlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { MemoryGameMeta, MemoryLesson } from '../../types/memory';
import { Emoji } from '../Emoji';
import { adminFetch } from './adminApi';

interface Props {
  token: string;
  adminRole: 'owner' | 'admin' | 'moderator';
}

type SubTab = 'games' | 'lessons' | 'analytics';

interface MemoryAnalyticsRes {
  summary: {
    totalRuns: number;
    activePlayers: number;
    avgScore: number;
    avgAccuracy: number;
    publishedLessons: number;
  };
  games: Array<{
    id: string;
    title: string;
    emoji: string;
    active: boolean;
    played: number;
    winRate: number;
    avgScore: number;
    avgAccuracy: number;
  }>;
  diffDist: { easy: number; medium: number; hard: number };
  recentResults: Array<{
    id: string;
    userName?: string;
    userId: string;
    gameId: string;
    difficulty: string;
    score: number;
    accuracy: number;
    won: boolean;
    createdAt: string;
  }>;
}

export const AdminMemoryPage: React.FC<Props> = ({ token, adminRole }) => {
  const qc = useQueryClient();
  const canEdit = adminRole === 'owner' || adminRole === 'admin';
  const [subTab, setSubTab] = useState<SubTab>('games');
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Draft overrides for inline game edits
  const [gameDrafts, setGameDrafts] = useState<
    Record<string, { title?: string; shortDesc?: string; emoji?: string; sortOrder?: number }>
  >({});

  // Lesson editor state
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonEmoji, setLessonEmoji] = useState('🧠');
  const [lessonSummary, setLessonSummary] = useState('');
  const [lessonDuration, setLessonDuration] = useState(4);
  const [lessonOrder, setLessonOrder] = useState(10);
  const [lessonPublished, setLessonPublished] = useState(true);
  const [lessonContentMd, setLessonContentMd] = useState('');

  const { data: gamesData } = useQuery({
    queryKey: ['admin-memory-games'],
    queryFn: () => adminFetch<{ games: MemoryGameMeta[] }>('/api/admin/memory/games', token),
  });

  const { data: lessonsData } = useQuery({
    queryKey: ['admin-memory-lessons'],
    queryFn: () => adminFetch<{ lessons: MemoryLesson[] }>('/api/admin/memory/lessons', token),
  });

  const { data: analyticsData } = useQuery({
    queryKey: ['admin-memory-analytics'],
    queryFn: () => adminFetch<MemoryAnalyticsRes>('/api/admin/memory/analytics', token),
    enabled: subTab === 'analytics',
  });

  const showNotice = (msg: string) => {
    setErrorMsg('');
    setNotice(msg);
  };

  const showError = (err: unknown) => {
    setNotice('');
    setErrorMsg(err instanceof Error ? err.message : 'Xatolik yuz berdi');
  };

  const updateGameMut = useMutation({
    mutationFn: (payload: {
      id: string;
      title?: string;
      shortDesc?: string;
      emoji?: string;
      sortOrder?: number;
      active?: boolean;
    }) => {
      const { id, ...body } = payload;
      return adminFetch<{ game: MemoryGameMeta }>(`/api/admin/memory/games/${id}`, token, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
    },
    onSuccess: (res) => {
      showNotice(`"${res.game.title}" saqlandi`);
      void qc.invalidateQueries({ queryKey: ['admin-memory-games'] });
    },
    onError: showError,
  });

  const handleUploadGameImage = (gameId: string, file: File | undefined) => {
    if (!file || !canEdit) return;
    if (file.size > 4_000_000) {
      setErrorMsg('Rasm hajmi 4 MB dan oshmasligi kerak');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await adminFetch(`/api/admin/memory/games/${gameId}/image`, token, {
          method: 'POST',
          body: JSON.stringify({
            fileName: file.name,
            base64Data: String(reader.result || ''),
          }),
        });
        showNotice("O'yin muqova rasmi yangilandi");
        void qc.invalidateQueries({ queryKey: ['admin-memory-games'] });
      } catch (err) {
        showError(err);
      }
    };
    reader.readAsDataURL(file);
  };

  const deleteGameImageMut = useMutation({
    mutationFn: (gameId: string) =>
      adminFetch(`/api/admin/memory/games/${gameId}/image`, token, { method: 'DELETE' }),
    onSuccess: () => {
      showNotice("O'yin rasmi olib tashlandi");
      void qc.invalidateQueries({ queryKey: ['admin-memory-games'] });
    },
    onError: showError,
  });

  const resetLessonForm = () => {
    setEditingLessonId(null);
    setLessonTitle('');
    setLessonEmoji('🧠');
    setLessonSummary('');
    setLessonDuration(4);
    setLessonOrder((lessonsData?.lessons.length || 9) + 1);
    setLessonPublished(true);
    setLessonContentMd('');
  };

  const startEditLesson = (lesson: MemoryLesson) => {
    setEditingLessonId(lesson.id);
    setLessonTitle(lesson.title);
    setLessonEmoji(lesson.emoji);
    setLessonSummary(lesson.summary);
    setLessonDuration(lesson.durationMin);
    setLessonOrder(lesson.sortOrder);
    setLessonPublished(lesson.published);
    setLessonContentMd(lesson.contentMd);
  };

  const saveLessonMut = useMutation({
    mutationFn: () => {
      const payload = {
        title: lessonTitle.trim(),
        emoji: lessonEmoji.trim() || '🧠',
        summary: lessonSummary.trim(),
        durationMin: Number(lessonDuration) || 4,
        sortOrder: Number(lessonOrder) || 10,
        published: lessonPublished,
        contentMd: lessonContentMd.trim(),
      };
      if (editingLessonId) {
        return adminFetch(`/api/admin/memory/lessons/${editingLessonId}`, token, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      }
      return adminFetch('/api/admin/memory/lessons', token, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      showNotice(editingLessonId ? 'Dars yangilandi' : 'Yangi xotira darsi yaratildi');
      resetLessonForm();
      void qc.invalidateQueries({ queryKey: ['admin-memory-lessons'] });
    },
    onError: showError,
  });

  const toggleLessonPublishedMut = useMutation({
    mutationFn: (lesson: MemoryLesson) =>
      adminFetch(`/api/admin/memory/lessons/${lesson.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({ published: !lesson.published }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-memory-lessons'] });
    },
    onError: showError,
  });

  const deleteLessonMut = useMutation({
    mutationFn: (id: string) =>
      adminFetch(`/api/admin/memory/lessons/${id}`, token, { method: 'DELETE' }),
    onSuccess: () => {
      showNotice("Dars o'chirildi");
      if (editingLessonId) resetLessonForm();
      void qc.invalidateQueries({ queryKey: ['admin-memory-lessons'] });
    },
    onError: showError,
  });

  const games = gamesData?.games || [];
  const lessons = lessonsData?.lessons || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Brain className="w-5 h-5 text-[#C8F53A]" />
            <span>Xotira portali boshqaruvi</span>
          </h2>
          <p className="text-xs text-[#9CA3AF]">
            10 ta xotira o‘yini, muqova rasmlari, xotira texnikalari darslari va statistika
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-[#1E2029] p-1 rounded-xl border border-white/[0.06]">
          {(
            [
              { id: 'games', label: "O'yinlar", icon: Gamepad2 },
              { id: 'lessons', label: 'Darslar', icon: BookOpen },
              { id: 'analytics', label: 'Analitika', icon: BarChart3 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                  active ? 'bg-[#C8F53A] text-[#14151C]' : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-xl bg-[#C8F53A]/15 border border-[#C8F53A]/30 text-[#C8F53A] text-xs font-bold">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* SUBTAB 1: O'YINLAR */}
      {subTab === 'games' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {games.map((g) => {
            const draft = gameDrafts[g.id] || {};
            const titleVal = draft.title ?? g.title;
            const descVal = draft.shortDesc ?? g.shortDesc;
            const emojiVal = draft.emoji ?? g.emoji;
            const orderVal = draft.sortOrder ?? g.sortOrder;
            const dirty =
              draft.title !== undefined ||
              draft.shortDesc !== undefined ||
              draft.emoji !== undefined ||
              draft.sortOrder !== undefined;

            return (
              <div
                key={g.id}
                className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {g.coverImageUrl ? (
                      <img
                        src={g.coverImageUrl}
                        alt={g.title}
                        className="w-12 h-12 rounded-xl object-cover border border-white/15 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#14151C] border border-white/10 flex items-center justify-center shrink-0">
                        <Emoji symbol={emojiVal} fontOnly className="text-2xl" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-white truncate">{g.title}</div>
                      <div className="text-[11px] text-[#9CA3AF]">
                        {g.memoryTypeLabel} · <span className="font-mono-nums">{g.id}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canEdit || updateGameMut.isPending}
                    onClick={() => updateGameMut.mutate({ id: g.id, active: !g.active })}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50 ${
                      g.active
                        ? 'bg-[#C8F53A]/15 text-[#C8F53A] border border-[#C8F53A]/30'
                        : 'bg-[#2A2B35] text-[#9CA3AF]'
                    }`}
                  >
                    {g.active ? 'Faol' : 'Yashirin'}
                  </button>
                </div>

                <div className="grid grid-cols-12 gap-2">
                  <input
                    value={emojiVal}
                    disabled={!canEdit}
                    onChange={(e) =>
                      setGameDrafts((prev) => ({
                        ...prev,
                        [g.id]: { ...prev[g.id], emoji: e.target.value },
                      }))
                    }
                    aria-label={`${g.title} emojisi`}
                    className="col-span-2 px-2.5 py-2 rounded-xl bg-[#14151C] border border-white/10 text-center text-sm text-white"
                  />
                  <input
                    value={titleVal}
                    disabled={!canEdit}
                    onChange={(e) =>
                      setGameDrafts((prev) => ({
                        ...prev,
                        [g.id]: { ...prev[g.id], title: e.target.value },
                      }))
                    }
                    aria-label={`${g.title} nomi`}
                    className="col-span-8 px-3 py-2 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    max={100}
                    disabled={!canEdit}
                    value={orderVal}
                    onChange={(e) =>
                      setGameDrafts((prev) => ({
                        ...prev,
                        [g.id]: { ...prev[g.id], sortOrder: Number(e.target.value) },
                      }))
                    }
                    aria-label={`${g.title} tartibi`}
                    className="col-span-2 px-2.5 py-2 rounded-xl bg-[#14151C] border border-white/10 text-xs font-mono-nums text-white text-center"
                  />
                </div>

                <input
                  value={descVal}
                  disabled={!canEdit}
                  onChange={(e) =>
                    setGameDrafts((prev) => ({
                      ...prev,
                      [g.id]: { ...prev[g.id], shortDesc: e.target.value },
                    }))
                  }
                  aria-label={`${g.title} tavsifi`}
                  className="w-full px-3 py-2 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
                />

                {canEdit && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <label className="min-h-[36px] px-3 rounded-xl bg-[#2A2B35] hover:bg-[#353744] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                        <ImagePlus className="w-3.5 h-3.5 text-[#C8F53A]" />
                        <span>{g.coverImageUrl ? 'Rasmni almashtirish' : 'Muqova yuklash'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => handleUploadGameImage(g.id, e.target.files?.[0])}
                        />
                      </label>
                      {g.coverImageUrl && (
                        <button
                          type="button"
                          onClick={() => deleteGameImageMut.mutate(g.id)}
                          aria-label={`${g.title} rasmini o'chirish`}
                          className="min-h-[36px] px-2.5 rounded-xl bg-rose-500/15 text-rose-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Rasmni o‘chirish</span>
                        </button>
                      )}
                    </div>

                    {dirty && (
                      <button
                        type="button"
                        disabled={updateGameMut.isPending}
                        onClick={() => {
                          updateGameMut.mutate(
                            {
                              id: g.id,
                              title: titleVal,
                              shortDesc: descVal,
                              emoji: emojiVal,
                              sortOrder: orderVal,
                            },
                            {
                              onSuccess: () => {
                                setGameDrafts((prev) => {
                                  const next = { ...prev };
                                  delete next[g.id];
                                  return next;
                                });
                              },
                            }
                          );
                        }}
                        className="min-h-[36px] px-3.5 rounded-xl bg-[#C8F53A] text-[#14151C] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Saqlash</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* SUBTAB 2: DARSLAR */}
      {subTab === 'lessons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {canEdit && (
            <div className="lg:col-span-5 bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-3 h-fit">
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-white">
                  {editingLessonId ? 'Darsni tahrirlash' : "Yangi dars qo'shish"}
                </span>
                {editingLessonId && (
                  <button
                    type="button"
                    onClick={resetLessonForm}
                    className="text-xs text-[#9CA3AF] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Bekor qilish</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-12 gap-2">
                <input
                  value={lessonEmoji}
                  onChange={(e) => setLessonEmoji(e.target.value)}
                  placeholder="🧠"
                  aria-label="Dars emojisi"
                  className="col-span-2 px-2.5 py-2.5 rounded-xl bg-[#14151C] border border-white/10 text-center text-sm text-white"
                />
                <input
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="Dars sarlavhasi..."
                  className="col-span-10 px-3.5 py-2.5 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
                />
              </div>

              <input
                value={lessonSummary}
                onChange={(e) => setLessonSummary(e.target.value)}
                placeholder="Qisqa tavsif..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
              />

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-[#9CA3AF] mb-1">Vaqt (daq)</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={lessonDuration}
                    onChange={(e) => setLessonDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-[#14151C] border border-white/10 text-xs font-mono-nums text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#9CA3AF] mb-1">Tartib</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={lessonOrder}
                    onChange={(e) => setLessonOrder(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-[#14151C] border border-white/10 text-xs font-mono-nums text-white"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => setLessonPublished((p) => !p)}
                    className={`w-full min-h-[36px] rounded-xl text-xs font-bold cursor-pointer ${
                      lessonPublished
                        ? 'bg-[#C8F53A]/15 text-[#C8F53A] border border-[#C8F53A]/30'
                        : 'bg-[#14151C] text-[#9CA3AF] border border-white/10'
                    }`}
                  >
                    {lessonPublished ? 'Chop etilgan' : 'Qoralama'}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-[#9CA3AF] mb-1">
                  Dars matni (Markdown: ## sarlavha, - ro‘yxat)
                </label>
                <textarea
                  rows={6}
                  value={lessonContentMd}
                  onChange={(e) => setLessonContentMd(e.target.value)}
                  placeholder="## Asosiy qoida&#10;- Birinchi qadam..."
                  className="w-full p-3 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
                />
              </div>

              <button
                type="button"
                disabled={
                  !lessonTitle.trim() ||
                  !lessonSummary.trim() ||
                  lessonContentMd.trim().length < 10 ||
                  saveLessonMut.isPending
                }
                onClick={() => saveLessonMut.mutate()}
                className="w-full min-h-[44px] rounded-xl bg-[#C8F53A] text-[#14151C] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {saveLessonMut.isPending
                    ? 'Saqlanmoqda...'
                    : editingLessonId
                      ? 'Darsni yangilash'
                      : 'Dars yaratish'}
                </span>
              </button>
            </div>
          )}

          <div className={`${canEdit ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-2.5`}>
            {lessons.map((lesson) => (
              <div
                key={lesson.id}
                className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#14151C] border border-white/10 flex items-center justify-center shrink-0">
                    <Emoji symbol={lesson.emoji} fontOnly className="text-xl" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-white">{lesson.title}</span>
                      <span className="text-[11px] font-mono-nums text-[#9CA3AF]">
                        #{lesson.sortOrder} · {lesson.durationMin} daq
                      </span>
                    </div>
                    <p className="text-[11px] text-[#9CA3AF] mt-0.5 line-clamp-2">{lesson.summary}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => toggleLessonPublishedMut.mutate(lesson)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                      lesson.published
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {lesson.published ? 'Chop etilgan' : 'Qoralama'}
                  </button>
                  {canEdit && (
                    <>
                      <button
                        type="button"
                        onClick={() => startEditLesson(lesson)}
                        aria-label={`${lesson.title} tahrirlash`}
                        className="w-9 h-9 rounded-lg bg-[#2A2B35] text-white flex items-center justify-center hover:text-[#C8F53A] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLessonMut.mutate(lesson.id)}
                        aria-label={`${lesson.title} o'chirish`}
                        className="w-9 h-9 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center hover:bg-rose-500/25 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 3: ANALITIKA */}
      {subTab === 'analytics' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: "Jami o'yinlar", value: analyticsData?.summary.totalRuns ?? 0 },
              { label: 'Faol ishtirokchilar', value: analyticsData?.summary.activePlayers ?? 0 },
              { label: "O'rtacha ball", value: analyticsData?.summary.avgScore ?? 0 },
              { label: "O'rtacha aniqlik", value: `${analyticsData?.summary.avgAccuracy ?? 0}%` },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-4"
              >
                <div className="text-[11px] text-[#9CA3AF]">{stat.label}</div>
                <div className="text-2xl font-extrabold font-mono-nums text-white mt-1">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-4 space-y-3">
            <div className="text-xs font-extrabold text-white">Qiyinlik darajasi taqsimoti</div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Oson', count: analyticsData?.diffDist.easy ?? 0 },
                { label: "O'rta", count: analyticsData?.diffDist.medium ?? 0 },
                { label: 'Qiyin', count: analyticsData?.diffDist.hard ?? 0 },
              ].map((d) => (
                <div key={d.label} className="bg-[#14151C] p-3 rounded-xl border border-white/[0.04]">
                  <div className="text-[11px] text-[#9CA3AF]">{d.label}</div>
                  <div className="text-lg font-extrabold font-mono-nums text-[#C8F53A]">{d.count}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.06] text-[#9CA3AF]">
                <tr>
                  <th className="p-3">O‘yin</th>
                  <th className="p-3">Holat</th>
                  <th className="p-3">O‘ynalgan</th>
                  <th className="p-3">G‘alaba %</th>
                  <th className="p-3">O‘rtacha ball</th>
                  <th className="p-3">Aniqlik %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {(analyticsData?.games || []).map((g) => (
                  <tr key={g.id}>
                    <td className="p-3 font-bold text-white">
                      <span className="inline-flex items-center gap-2">
                        <Emoji symbol={g.emoji} fontOnly className="text-base" />
                        <span>{g.title}</span>
                      </span>
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          g.active
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-[#2A2B35] text-[#9CA3AF]'
                        }`}
                      >
                        {g.active ? 'Faol' : 'Yashirin'}
                      </span>
                    </td>
                    <td className="p-3 font-mono-nums text-white">{g.played}</td>
                    <td className="p-3 font-mono-nums text-[#C8F53A]">{g.winRate}%</td>
                    <td className="p-3 font-mono-nums text-white">{g.avgScore}</td>
                    <td className="p-3 font-mono-nums text-[#9CA3AF]">{g.avgAccuracy}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
