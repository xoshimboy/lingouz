import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Lock,
  PlayCircle,
  Search,
} from 'lucide-react';
import { COURSES } from '../../data/courses';
import { computeCourseStats } from '../../lib/courseLogic';
import { useCourseStore } from '../../store/useCourseStore';
import type { CourseMeta } from '../../types/courses';

interface CourseDetailViewProps {
  course: CourseMeta;
  onBack: () => void;
  onOpenLesson: (lessonId: string) => void;
}

export const CourseDetailView: React.FC<CourseDetailViewProps> = ({
  course,
  onBack,
  onOpenLesson,
}) => {
  const [query, setQuery] = useState('');
  const progressByKey = useCourseStore((s) => s.progressByKey);
  const attempts = useCourseStore((s) => s.attempts);

  const stats = useMemo(
    () => computeCourseStats(COURSES, Object.values(progressByKey), attempts),
    [progressByKey, attempts]
  );

  const courseStat = stats.courseSummaries.find((s) => s.courseId === course.id);

  const lessonHealthMap = useMemo(() => {
    const map = new Map<
      string,
      { latestScore: number; passed: boolean; isWeak: boolean }
    >();
    for (const item of stats.attemptedLessons) {
      if (item.courseId === course.id) {
        map.set(item.lessonId, {
          latestScore: item.latestScore ?? 0,
          passed: item.passed,
          isWeak: item.isWeak,
        });
      }
    }
    return map;
  }, [stats.attemptedLessons, course.id]);

  const filteredLessons = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return course.lessons;
    return course.lessons.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        String(l.number).includes(q) ||
        `${l.number}-dars`.includes(q)
    );
  }, [course.lessons, query]);

  return (
    <div className="ios-glass-canvas rounded-[28px] p-4 sm:p-5 space-y-4 border border-white/15 text-white">
      {/* Frosted Sticky Navigation Header */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 rounded-full ios-glass-subtle text-xs font-bold text-white flex items-center gap-1.5 hover:bg-white/15 active:scale-[0.97] transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kurslar</span>
        </button>

        <div className="text-right min-w-0">
          <div className="text-xs font-mono-nums text-white/75">
            {courseStat?.passedLessons || 0}/{courseStat?.unlockedLessons || course.totalLessons} dars ({courseStat?.progressPct || 0}%)
          </div>
          <div className="text-[11px] text-white/50">{course.lessonCountLabel}</div>
        </div>
      </div>

      {/* Course Title & Progress Card */}
      <div className="rounded-3xl ios-glass-card p-5 space-y-3">
        <div>
          <h1 className="text-lg font-extrabold text-white">{course.title}</h1>
          <p className="text-xs text-white/65 mt-1">{course.subtitle}</p>
        </div>
        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-white transition-all duration-300"
            style={{ width: `${courseStat?.progressPct || 0}%` }}
          />
        </div>
      </div>

      {/* Search Lessons */}
      <div className="relative">
        <Search className="w-4 h-4 text-white/45 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Dars yoki mavzu qidirish..."
          className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl ios-glass-subtle text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/45"
        />
      </div>

      {/* Sequential Lessons List */}
      <div className="space-y-2.5">
        {filteredLessons.map((lesson) => {
          const prog = progressByKey[`${course.id}:${lesson.id}`];
          const health = lessonHealthMap.get(lesson.id);
          const isWeak = Boolean(health?.isWeak);
          const passed = Boolean(health?.passed);
          const watched = Boolean(prog?.watched);

          const numberLabel =
            course.id === 'ingliz-tili' && lesson.number === 0
              ? 'Kirish (0-dars)'
              : `${lesson.number}-dars`;

          if (lesson.locked) {
            return (
              <div
                key={lesson.id}
                aria-disabled="true"
                className="w-full rounded-2xl ios-glass-subtle opacity-55 px-4 py-3.5 flex items-center justify-between gap-3 select-none cursor-not-allowed"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4 text-white/60" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono-nums text-white/55">
                      {numberLabel}
                    </div>
                    <div className="text-sm font-bold text-white/80 truncate">
                      {lesson.title}
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-white/80 shrink-0">
                  Tez orada
                </span>
              </div>
            );
          }

          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => onOpenLesson(lesson.id)}
              className={`w-full text-left rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 transition hover:border-white/35 active:scale-[0.985] cursor-pointer ${
                isWeak ? 'ios-red-glow' : 'ios-glass-card'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-mono-nums text-xs font-extrabold ${
                    isWeak
                      ? 'bg-red-500/25 border border-red-400/60 text-red-100'
                      : passed
                      ? 'bg-white text-black'
                      : 'bg-white/10 border border-white/15 text-white'
                  }`}
                >
                  {isWeak ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : passed ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    lesson.number
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] text-white/55 font-mono-nums">
                    <span>{numberLabel}</span>
                    {watched && <span>· Ko'rilgan</span>}
                    {health && (
                      <span className={isWeak ? 'text-red-200 font-bold' : 'text-white/80'}>
                        · Test: {health.latestScore}%
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-bold text-white truncate mt-0.5">
                    {lesson.title}
                  </div>
                  {isWeak && (
                    <div className="text-[11px] text-red-200 font-semibold mt-0.5">
                      Xato qilingan — qayta o'rganing
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!passed && !isWeak && <PlayCircle className="w-4 h-4 text-white/60" />}
                <ChevronRight className="w-4 h-4 text-white/55" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
