import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, Play, Volume2 } from 'lucide-react';
import { WORDS } from '../../data/words';
import { speakEnglish } from '../../lib/audio';
import { useLingoStore } from '../../store/useLingoStore';
import { Emoji } from '../Emoji';
import {
  CoursePlatformRouter,
  type CourseRouteState,
} from '../courses/CoursePlatformRouter';

interface LessonsScreenProps {
  courseRoute?: CourseRouteState;
  onNavigateCourse?: (route: CourseRouteState) => void;
}

export const LessonsScreen: React.FC<LessonsScreenProps> = ({
  courseRoute = { kind: 'hub' },
  onNavigateCourse,
}) => {
  const [localRoute, setLocalRoute] = useState<CourseRouteState>({ kind: 'hub' });
  const [practiceOpen, setPracticeOpen] = useState(false);

  const lessons = useLingoStore((s) => s.lessons);
  const activeLessonId = useLingoStore((s) => s.activeLessonId);
  const setActiveLessonId = useLingoStore((s) => s.setActiveLessonId);
  const advanceLessonProgress = useLingoStore((s) => s.advanceLessonProgress);

  const activeRoute = onNavigateCourse ? courseRoute : localRoute;
  const handleNavigate = (next: CourseRouteState) => {
    if (onNavigateCourse) onNavigateCourse(next);
    else setLocalRoute(next);
  };

  const activeLesson = lessons.find((l) => l.id === activeLessonId) || lessons[0];
  const lessonWords = WORDS.filter((w) => activeLesson.practiceWords.includes(w.id));

  return (
    <div className="space-y-5 pb-[118px]">
      <header className="sticky top-0 z-30 -mx-4 px-4 py-3 bg-[#14151C]/85 backdrop-blur-xl border-b border-white/[0.04] flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
          <span>Darslar</span>
          <Emoji symbol="📚" className="text-xl" />
        </h1>
        <span className="text-xs font-bold text-white/80">
          4 kurs · 191 dars
        </span>
      </header>

      <div className="h-2" aria-hidden="true" />

      {/* Main Monochrome iOS Frosted Glass 4-Course Platform */}
      <CoursePlatformRouter route={activeRoute} onNavigate={handleNavigate} />

      {/* Optional Interactive Quick Practice Section preserved cleanly */}
      {activeRoute.kind === 'hub' && (
        <section className="card-surface overflow-hidden">
          <button
            type="button"
            onClick={() => setPracticeOpen((v) => !v)}
            className="w-full p-4 flex items-center justify-between text-left cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-white">
                Tezkor interaktiv grammatika mashqi
              </div>
              <div className="text-xs text-[#9CA3AF]">
                {activeLesson.title} ({activeLesson.progress}%)
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-[#9CA3AF] transition-transform ${
                practiceOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {practiceOpen && (
            <div className="px-4 pb-4 space-y-4 border-t border-white/[0.06] pt-3">
              <div className="flex items-center gap-2 flex-wrap">
                {lessons.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setActiveLessonId(l.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      l.id === activeLesson.id
                        ? 'bg-[#C8F53A] text-[#14151C]'
                        : 'bg-[#14151C] text-white/75 border border-white/10'
                    }`}
                  >
                    {l.title}
                  </button>
                ))}
              </div>

              <div className="bg-[#14151C] rounded-2xl p-3.5 border border-white/[0.05] space-y-1.5">
                <div className="text-xs font-bold text-[#38BDF8]">Grammatika eslatmasi</div>
                <p className="text-xs text-white/90 leading-relaxed">
                  {activeLesson.grammarTip}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {lessonWords.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => speakEnglish(w.en)}
                    className="bg-[#14151C] rounded-2xl p-2.5 border border-white/[0.05] text-left flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white truncate">
                        {w.en}
                      </div>
                      <div className="text-[11px] text-[#9CA3AF] truncate">{w.uz}</div>
                    </div>
                    <Volume2 className="w-4 h-4 text-[#C8F53A] shrink-0" />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => advanceLessonProgress(activeLesson.id, 25)}
                className="w-full min-h-[44px] rounded-full bg-[#C8F53A] text-[#14151C] font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                {activeLesson.progress >= 100 ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Mashqni takrorlash (+25 XP)</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Bosqichni bajarish (+25% · +25 XP)</span>
                  </>
                )}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
