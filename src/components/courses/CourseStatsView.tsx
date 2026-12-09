import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Eye,
} from 'lucide-react';
import { COURSES } from '../../data/courses';
import { computeCourseStats } from '../../lib/courseLogic';
import { useCourseStore } from '../../store/useCourseStore';
import type { CourseId } from '../../types/courses';

interface CourseStatsViewProps {
  onBack: () => void;
  onOpenLesson: (courseId: CourseId, lessonId: string) => void;
}

export const CourseStatsView: React.FC<CourseStatsViewProps> = ({
  onBack,
  onOpenLesson,
}) => {
  const progressByKey = useCourseStore((s) => s.progressByKey);
  const attempts = useCourseStore((s) => s.attempts);

  const stats = useMemo(
    () => computeCourseStats(COURSES, Object.values(progressByKey), attempts),
    [progressByKey, attempts]
  );

  return (
    <div className="ios-glass-canvas rounded-[28px] p-4 sm:p-5 space-y-5 border border-white/15 text-white">
      {/* Sticky Header */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 rounded-full ios-glass-subtle text-xs font-bold text-white flex items-center gap-1.5 hover:bg-white/15 active:scale-[0.97] transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kurslar</span>
        </button>

        <h1 className="text-base font-extrabold text-white">O'quv statistikasi</h1>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl ios-glass-card p-3.5">
          <div className="text-[11px] text-white/55">Umumiy foiz</div>
          <div className="text-2xl font-extrabold font-mono-nums text-white mt-0.5">
            {stats.overallPassRate}%
          </div>
        </div>
        <div className="rounded-2xl ios-glass-card p-3.5">
          <div className="text-[11px] text-white/55">O'tilgan dars</div>
          <div className="text-2xl font-extrabold font-mono-nums text-white mt-0.5">
            {stats.passedLessonsCount}
          </div>
        </div>
        <div className="rounded-2xl ios-glass-card p-3.5">
          <div className="text-[11px] text-white/55 flex items-center gap-1">
            <Eye className="w-3 h-3" />
            <span>Ko'rilgan</span>
          </div>
          <div className="text-2xl font-extrabold font-mono-nums text-white mt-0.5">
            {stats.watchedLessonsCount}
          </div>
        </div>
      </div>

      {/* Per-Course Progress */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-extrabold text-white px-0.5">
          Kurslar bo'yicha progress
        </h2>
        <div className="space-y-2.5">
          {stats.courseSummaries.map((cs) => (
            <div
              key={cs.courseId}
              className={`rounded-2xl p-4 space-y-2 ${
                cs.weakLessons > 0 ? 'ios-red-glow' : 'ios-glass-card'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-white">{cs.title}</span>
                <span className="font-mono-nums text-white/80">
                  {cs.passedLessons}/{cs.unlockedLessons} ({cs.progressPct}%)
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    cs.weakLessons > 0 ? 'bg-red-400' : 'bg-white'
                  }`}
                  style={{ width: `${cs.progressPct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Weaknesses Ranked by Most Mistakes */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-extrabold text-white flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-red-400" />
            <span>Zaif joylar ({stats.weakLessons.length})</span>
          </h2>
          <span className="text-[11px] text-white/55">Eng ko'p xatolar yuqorida</span>
        </div>

        {stats.weakLessons.length === 0 ? (
          <div className="rounded-3xl ios-glass-card p-5 text-center space-y-1.5">
            <CheckCircle2 className="w-8 h-8 text-white mx-auto" />
            <div className="text-sm font-bold text-white">Hozircha zaif joylar yo'q</div>
            <p className="text-xs text-white/60">
              70% dan past natija chiqqan darslar shu yerda qizil belgi bilan chiqadi va qayta topshirib 70%+ olsangiz yo'qoladi.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {stats.weakLessons.map((w) => (
              <div
                key={`${w.courseId}:${w.lessonId}`}
                className="rounded-3xl ios-red-glow p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-red-200 font-semibold">
                      {w.courseTitle} · {w.lessonNumber}-dars
                    </div>
                    <h3 className="text-sm font-extrabold text-white mt-0.5">
                      {w.lessonTitle}
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-red-500 text-white text-[11px] font-mono-nums font-bold shrink-0">
                    {w.latestScore}%
                  </span>
                </div>

                {w.topicWrong.length > 0 && (
                  <p className="text-xs text-red-100 font-semibold">
                    Siz bu mavzuda xato qildingiz, qayta o'rganing ({w.topicWrong.length} ta mavzu xatosi)
                  </p>
                )}
                {w.vocabWrong.length > 0 && (
                  <p className="text-xs text-red-100 font-semibold">
                    Lug'atdan {w.vocabWrong.length} ta xato, qayta yodlang, aks holda imtihondan yiqilasiz
                  </p>
                )}

                {w.vocabWrong.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {w.vocabWrong.map((vw, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-black/40 border border-red-300/30 text-[11px] text-white"
                      >
                        {vw}
                      </span>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onOpenLesson(w.courseId, w.lessonId)}
                  className="w-full min-h-[42px] rounded-full bg-white text-black text-xs font-extrabold flex items-center justify-center gap-1.5 hover:bg-white/90 active:scale-[0.98] transition cursor-pointer"
                >
                  <span>Qayta o'rganish va test</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Detailed Attempt History */}
      {stats.attemptedLessons.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-sm font-extrabold text-white px-0.5">
            Topshirilgan testlar ({stats.attemptedLessons.length})
          </h2>
          <div className="space-y-2">
            {stats.attemptedLessons.map((item) => (
              <button
                key={`${item.courseId}:${item.lessonId}`}
                type="button"
                onClick={() => onOpenLesson(item.courseId, item.lessonId)}
                className={`w-full text-left rounded-2xl px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer ${
                  item.isWeak ? 'ios-red-glow' : 'ios-glass-card'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-white/55 truncate">
                    {item.courseTitle} · {item.lessonNumber}-dars
                  </div>
                  <div className="text-xs font-bold text-white truncate">
                    {item.lessonTitle}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-extrabold font-mono-nums text-white">
                    {item.latestScore}%
                  </div>
                  <div className="text-[10px] text-white/60">
                    {item.passed ? "O'tgan ✓" : 'Qayta topshirish'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
