import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  BarChart2,
  ChevronRight,
  Languages,
  Monitor,
  Scissors,
  Smartphone,
} from 'lucide-react';
import { COURSES } from '../../data/courses';
import { computeCourseStats } from '../../lib/courseLogic';
import { useCourseStore } from '../../store/useCourseStore';
import { useLingoStore } from '../../store/useLingoStore';
import type { CourseId, CourseMeta } from '../../types/courses';
import { Avatar } from '../Avatar';
import { CourseAuthModal } from './CourseAuthModal';

interface CoursesHubViewProps {
  onSelectCourse: (courseId: CourseId) => void;
  onOpenStats: () => void;
}

function renderCourseIcon(name: CourseMeta['iconName']) {
  const cls = 'w-6 h-6 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]';
  if (name === 'languages') {
    return (
      <div className="w-12 h-12 rounded-[16px] bg-gradient-to-br from-[#38BDF8] to-[#2563EB] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_18px_rgba(37,99,235,0.35)] flex items-center justify-center shrink-0">
        <Languages className={cls} />
      </div>
    );
  }
  if (name === 'scissors') {
    return (
      <div className="w-12 h-12 rounded-[16px] bg-gradient-to-br from-[#F43F5E] to-[#9333EA] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_18px_rgba(147,51,234,0.35)] flex items-center justify-center shrink-0">
        <Scissors className={cls} />
      </div>
    );
  }
  if (name === 'smartphone') {
    return (
      <div className="w-12 h-12 rounded-[16px] bg-gradient-to-br from-[#F59E0B] to-[#EA580C] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_18px_rgba(234,88,12,0.35)] flex items-center justify-center shrink-0">
        <Smartphone className={cls} />
      </div>
    );
  }
  return (
    <div className="w-12 h-12 rounded-[16px] bg-gradient-to-br from-[#10B981] to-[#059669] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_18px_rgba(5,150,105,0.35)] flex items-center justify-center shrink-0">
      <Monitor className={cls} />
    </div>
  );
}

export const CoursesHubView: React.FC<CoursesHubViewProps> = ({
  onSelectCourse,
  onOpenStats,
}) => {
  const progressByKey = useCourseStore((s) => s.progressByKey);
  const attempts = useCourseStore((s) => s.attempts);
  const user = useLingoStore((s) => s.user);
  const [authOpen, setAuthOpen] = useState(false);

  const summary = useMemo(
    () => computeCourseStats(COURSES, Object.values(progressByKey), attempts),
    [progressByKey, attempts]
  );

  return (
    <div className="ios-glass-canvas rounded-[28px] p-4 sm:p-5 space-y-5 border border-white/15 text-white">
      {/* Frosted Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] uppercase tracking-[0.16em] text-white/55 font-semibold">
            Ta'lim platformasi
          </span>
          <h2 className="text-xl font-extrabold text-white tracking-tight mt-0.5">
            4 ta kurs · 190+ video dars
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="min-h-[44px] pl-1.5 pr-3.5 rounded-full ios-glass-subtle text-xs font-semibold text-white flex items-center gap-2 hover:bg-white/15 active:scale-[0.97] transition cursor-pointer"
          >
            <Avatar src={user.avatar} name={user.name} sizeClass="w-8 h-8" />
            <span className="max-w-[96px] truncate">{user.name}</span>
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            className="min-h-[44px] px-4 rounded-full bg-white text-black text-xs font-bold flex items-center gap-1.5 hover:bg-white/90 active:scale-[0.97] transition cursor-pointer"
          >
            <BarChart2 className="w-4 h-4" />
            <span>Statistika</span>
          </button>
        </div>
      </div>

      {/* Overall Summary Glass Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl ios-glass-card p-3.5">
          <div className="text-[11px] text-white/55 font-medium">Umumiy natija</div>
          <div className="text-xl font-extrabold font-mono-nums text-white mt-0.5">
            {summary.overallPassRate}%
          </div>
        </div>
        <div className="rounded-2xl ios-glass-card p-3.5">
          <div className="text-[11px] text-white/55 font-medium">Topshirilgan</div>
          <div className="text-xl font-extrabold font-mono-nums text-white mt-0.5">
            {summary.passedLessonsCount}/{summary.totalUnlockedLessons}
          </div>
        </div>
        <div
          className={`rounded-2xl p-3.5 ${
            summary.weakLessons.length > 0 ? 'ios-red-glow' : 'ios-glass-card'
          }`}
        >
          <div className="text-[11px] text-white/75 font-medium">Zaif joylar</div>
          <div className="text-xl font-extrabold font-mono-nums text-white mt-0.5">
            {summary.weakLessons.length} ta
          </div>
        </div>
      </div>

      {/* 4 Courses Cards Grid */}
      <div className="grid grid-cols-1 gap-3.5">
        {COURSES.map((course, idx) => {
          const cs = summary.courseSummaries.find((s) => s.courseId === course.id);
          const hasWeak = (cs?.weakLessons || 0) > 0;
          const progressPct = cs?.progressPct || 0;
          const passedLessons = cs?.passedLessons || 0;
          const unlockedLessons = cs?.unlockedLessons || course.lessons.length;

          return (
            <motion.button
              key={course.id}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04, duration: 0.2 }}
              onClick={() => onSelectCourse(course.id)}
              className={`w-full text-left rounded-3xl p-4 sm:p-5 transition hover:border-white/35 active:scale-[0.985] cursor-pointer space-y-3.5 ${
                hasWeak ? 'ios-red-glow' : 'ios-glass-card'
              }`}
            >
              <div className="flex items-start gap-3.5">
                {renderCourseIcon(course.iconName)}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold text-white truncate">
                      {course.title}
                    </h3>
                    <ChevronRight className="w-4 h-4 text-white/60 shrink-0" />
                  </div>
                  <p className="text-xs text-white/65 line-clamp-2 mt-0.5">
                    {course.subtitle}
                  </p>
                </div>
              </div>

              {/* Metadata + Weak warning */}
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-white/85">{course.lessonCountLabel}</span>
                {hasWeak ? (
                  <span className="inline-flex items-center gap-1 text-red-200 font-bold">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{cs!.weakLessons} ta xato dars — qayta o'rganing</span>
                  </span>
                ) : (
                  <span className="font-mono-nums text-white/75">
                    {passedLessons}/{unlockedLessons} dars ({progressPct}%)
                  </span>
                )}
              </div>

              {/* Monochrome glass progress bar */}
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    hasWeak ? 'bg-red-400' : 'bg-white'
                  }`}
                  style={{ width: `${Math.max(progressPct, passedLessons > 0 ? 4 : 0)}%` }}
                />
              </div>
            </motion.button>
          );
        })}
      </div>

      <CourseAuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
};
