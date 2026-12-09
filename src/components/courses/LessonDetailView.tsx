import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Layers,
  RotateCcw,
} from 'lucide-react';
import { COURSES } from '../../data/courses';
import { buildLessonTestQuestions, computeCourseStats, gradeLessonTest } from '../../lib/courseLogic';
import { useCourseStore } from '../../store/useCourseStore';
import type { CourseLesson, CourseMeta, ShuffledTestQuestion } from '../../types/courses';

interface LessonDetailViewProps {
  course: CourseMeta;
  lesson: CourseLesson;
  onBackToCourse: () => void;
  onSelectLesson: (lessonId: string) => void;
}

type LessonTab = 'konspekt' | 'lugat' | 'test';

export const LessonDetailView: React.FC<LessonDetailViewProps> = ({
  course,
  lesson,
  onBackToCourse,
  onSelectLesson,
}) => {
  const progressByKey = useCourseStore((s) => s.progressByKey);
  const attempts = useCourseStore((s) => s.attempts);
  const setWatched = useCourseStore((s) => s.setWatched);
  const saveVocabLists = useCourseStore((s) => s.saveVocabLists);
  const submitTestAttempt = useCourseStore((s) => s.submitTestAttempt);

  const [tab, setTab] = useState<LessonTab>('konspekt');

  // Flashcard state (Lug'at)
  const [deck, setDeck] = useState(() => lesson.vocab.map((_, idx) => idx));
  const [deckPos, setDeckPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownTerms, setKnownTerms] = useState<string[]>(
    () => progressByKey[`${course.id}:${lesson.id}`]?.vocabKnown || []
  );
  const [unknownTerms, setUnknownTerms] = useState<string[]>(
    () => progressByKey[`${course.id}:${lesson.id}`]?.vocabUnknown || []
  );

  // Test state (20 shuffled questions per attempt)
  const [questions, setQuestions] = useState<ShuffledTestQuestion[]>(() =>
    buildLessonTestQuestions(course, lesson)
  );
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [submittedOutcome, setSubmittedOutcome] = useState<ReturnType<
    typeof gradeLessonTest
  > | null>(null);

  const progress = progressByKey[`${course.id}:${lesson.id}`];
  const watched = Boolean(progress?.watched);

  const stats = useMemo(
    () => computeCourseStats(COURSES, Object.values(progressByKey), attempts),
    [progressByKey, attempts]
  );

  const lessonHealth = stats.attemptedLessons.find(
    (a) => a.courseId === course.id && a.lessonId === lesson.id
  );

  const unlockedLessons = useMemo(
    () => course.lessons.filter((l) => !l.locked),
    [course.lessons]
  );
  const curUnlockedIdx = unlockedLessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = curUnlockedIdx > 0 ? unlockedLessons[curUnlockedIdx - 1] : null;
  const nextLesson =
    curUnlockedIdx >= 0 && curUnlockedIdx < unlockedLessons.length - 1
      ? unlockedLessons[curUnlockedIdx + 1]
      : null;

  const isWeakNow = Boolean(lessonHealth?.isWeak);

  const handleKnownChoice = (known: boolean) => {
    const vocabIdx = deck[deckPos];
    const item = lesson.vocab[vocabIdx];
    if (!item) return;

    let nextKnown = knownTerms.filter((t) => t !== item.term);
    let nextUnknown = unknownTerms.filter((t) => t !== item.term);
    if (known) {
      nextKnown = [...nextKnown, item.term];
    } else {
      nextUnknown = [...nextUnknown, item.term];
      // Repeat unknown card at the end of the queue
      setDeck((prev) => [...prev, vocabIdx]);
    }
    setKnownTerms(nextKnown);
    setUnknownTerms(nextUnknown);
    setFlipped(false);
    setDeckPos((p) => p + 1);
    void saveVocabLists(course.id, lesson.id, nextKnown, nextUnknown);
  };

  const resetFlashcards = () => {
    setDeck(lesson.vocab.map((_, idx) => idx));
    setDeckPos(0);
    setFlipped(false);
  };

  const handleSubmitTest = () => {
    const outcome = gradeLessonTest(questions, selectedAnswers);
    setSubmittedOutcome(outcome);
    void submitTestAttempt({
      courseId: course.id,
      lessonId: lesson.id,
      score: outcome.score,
      topicWrong: outcome.topicWrong,
      vocabWrong: outcome.vocabWrong,
    });
  };

  const handleRetakeTest = () => {
    setQuestions(buildLessonTestQuestions(course, lesson));
    setSelectedAnswers({});
    setSubmittedOutcome(null);
  };

  const currentVocabItem =
    deckPos < deck.length ? lesson.vocab[deck[deckPos]] : undefined;

  return (
    <div className="ios-glass-canvas rounded-[28px] p-4 sm:p-5 space-y-4 border border-white/15 text-white">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
        <button
          type="button"
          onClick={onBackToCourse}
          className="min-h-[44px] px-3.5 rounded-full ios-glass-subtle text-xs font-bold text-white flex items-center gap-1.5 hover:bg-white/15 active:scale-[0.97] transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Darslar</span>
        </button>

        <div className="flex items-center gap-1.5">
          {prevLesson && (
            <button
              type="button"
              onClick={() => onSelectLesson(prevLesson.id)}
              aria-label="Oldingi dars"
              className="min-w-[44px] min-h-[44px] rounded-full ios-glass-subtle flex items-center justify-center hover:bg-white/15 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          {nextLesson && (
            <button
              type="button"
              onClick={() => onSelectLesson(nextLesson.id)}
              aria-label="Keyingi dars"
              className="min-w-[44px] min-h-[44px] rounded-full ios-glass-subtle flex items-center justify-center hover:bg-white/15 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Lesson Header */}
      <div className="space-y-1">
        <div className="text-[11px] font-mono-nums text-white/55 uppercase tracking-wider">
          {course.title} · {lesson.number}-dars
        </div>
        <h1 className="text-lg font-extrabold text-white leading-snug">{lesson.title}</h1>
      </div>

      {/* Red Mistake Alert Banner (only shown when latest attempt failed < 70%) */}
      {isWeakNow && lessonHealth && (
        <div className="rounded-3xl ios-red-glow p-4 space-y-2 text-red-100">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Natija: {lessonHealth.latestScore}% (O'tish bali: 70%)</span>
          </div>
          {lessonHealth.topicWrong.length > 0 && (
            <p className="text-xs font-semibold">
              • Siz bu mavzuda xato qildingiz, qayta o'rganing
            </p>
          )}
          {lessonHealth.vocabWrong.length > 0 && (
            <p className="text-xs font-semibold">
              • Lug'atdan {lessonHealth.vocabWrong.length} ta xato, qayta yodlang, aks holda
              imtihondan yiqilasiz
            </p>
          )}
        </div>
      )}

      {/* Clean YouTube Embed Player (videoId only, no ?list=) */}
      {lesson.videoId && (
        <div className="rounded-3xl overflow-hidden border border-white/15 bg-black aspect-video shadow-2xl">
          <iframe
            className="w-full h-full"
            src={`https://www.youtube.com/embed/${lesson.videoId}`}
            title={lesson.title}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}

      {/* Watched Toggle */}
      <div className="flex items-center justify-between gap-3 rounded-2xl ios-glass-subtle px-4 py-3">
        <span className="text-xs font-semibold text-white/80">
          {watched ? "Video ko'rildi deb belgilangan" : "Videoni ko'rib bo'ldingizmi?"}
        </span>
        <button
          type="button"
          onClick={() => void setWatched(course.id, lesson.id, !watched)}
          className={`min-h-[40px] px-4 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
            watched
              ? 'bg-white text-black'
              : 'bg-white/10 text-white border border-white/20 hover:bg-white/20'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{watched ? "Ko'rildi" : 'Belgilash'}</span>
        </button>
      </div>

      {/* 3 Monochrome Glass Tabs: Konspekt / Lug'at / Test */}
      <div
        role="tablist"
        aria-label="Dars bo'limlari"
        className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl ios-glass-card"
      >
        {(
          [
            { id: 'konspekt', label: 'Konspekt', icon: BookOpen },
            { id: 'lugat', label: "Lug'at", icon: Layers },
            { id: 'test', label: 'Test (20)', icon: HelpCircle },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`min-h-[44px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                active ? 'bg-white text-black shadow-md' : 'text-white/75 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: KONSPEKT */}
      {tab === 'konspekt' && (
        <div className="rounded-3xl ios-glass-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-white">Dars konspekti</h2>
            <span className="text-[11px] font-mono-nums text-white/55">
              {lesson.konspekt.length} ta qoida va misol
            </span>
          </div>
          <div className="space-y-2.5">
            {lesson.konspekt.map((sentence, idx) => (
              <p
                key={idx}
                className="text-xs sm:text-[13px] text-white/90 leading-relaxed bg-white/[0.03] border border-white/[0.07] rounded-2xl px-3.5 py-2.5"
              >
                {sentence}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: LUG'AT (YODLASH REJIMI) */}
      {tab === 'lugat' && (
        <div className="space-y-4">
          {currentVocabItem ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-white/65 px-1">
                <span>
                  Karta: <strong className="text-white">{deckPos + 1}</strong> / {deck.length}
                </span>
                <span className="font-mono-nums">
                  Bilaman: {knownTerms.length} · Takror: {unknownTerms.length}
                </span>
              </div>

              {/* 3D Flip Card */}
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="w-full perspective-1000 cursor-pointer block text-left"
              >
                <div
                  className={`relative w-full min-h-[190px] transition-transform duration-300 transform-style-3d ${
                    flipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front (Term / English) */}
                  <div className="absolute inset-0 backface-hidden rounded-3xl ios-glass-card p-6 flex flex-col items-center justify-center text-center">
                    <span className="text-[11px] uppercase tracking-widest text-white/45 mb-2">
                      Atama / Inglizcha (tarjimani ko'rish uchun bosing)
                    </span>
                    <div className="text-2xl font-extrabold text-white">
                      {currentVocabItem.term}
                    </div>
                  </div>

                  {/* Back (Uzbek translation) */}
                  <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl ios-glass-card bg-white/[0.09] p-6 flex flex-col items-center justify-center text-center">
                    <span className="text-[11px] uppercase tracking-widest text-white/55 mb-2">
                      O'zbekcha tarjima
                    </span>
                    <div className="text-2xl font-extrabold text-white">
                      {currentVocabItem.translation}
                    </div>
                  </div>
                </div>
              </button>

              {/* Bilaman / Bilmayman Actions */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleKnownChoice(false)}
                  className="min-h-[48px] rounded-2xl ios-glass-subtle border border-white/20 text-sm font-bold text-white hover:bg-white/10 active:scale-[0.97] transition cursor-pointer"
                >
                  Bilmayman
                </button>
                <button
                  type="button"
                  onClick={() => handleKnownChoice(true)}
                  className="min-h-[48px] rounded-2xl bg-white text-black text-sm font-extrabold hover:bg-white/90 active:scale-[0.97] transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Bilaman</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl ios-glass-card p-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-white mx-auto" />
              <h3 className="text-base font-extrabold text-white">
                Lug'at mashqi yakunlandi!
              </h3>
              <p className="text-xs text-white/65">
                Barcha so'zlarni ko'rib chiqdingiz. Endi 20 savollik testda bilimingizni sinang.
              </p>
              <button
                type="button"
                onClick={resetFlashcards}
                className="min-h-[44px] px-5 rounded-full bg-white text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Qayta yodlash</span>
              </button>
            </div>
          )}

          {/* Full Word List reference */}
          <div className="rounded-3xl ios-glass-card p-4 space-y-2">
            <div className="text-xs font-bold text-white/70">Dars lug'ati ({lesson.vocab.length} ta)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {lesson.vocab.map((v) => {
                const isKnown = knownTerms.includes(v.term);
                return (
                  <div
                    key={v.term}
                    className="rounded-xl ios-glass-subtle px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-bold text-white">{v.term}</span>
                    <span className="text-white/65 text-right">
                      {v.translation} {isKnown ? '✓' : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TEST (20 SAVOL) */}
      {tab === 'test' && (
        <div className="space-y-4">
          {submittedOutcome ? (
            <div
              className={`rounded-3xl p-5 space-y-4 ${
                submittedOutcome.passed ? 'ios-glass-card' : 'ios-red-glow'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-white/70 font-semibold">Test natijangiz</div>
                  <div className="text-3xl font-extrabold font-mono-nums text-white mt-0.5">
                    {submittedOutcome.score}%
                  </div>
                  <div className="text-xs text-white/75 mt-1">
                    {submittedOutcome.correctCount} / {submittedOutcome.totalCount} to'g'ri javob
                  </div>
                </div>

                <div
                  className={`px-4 py-2 rounded-full text-xs font-extrabold ${
                    submittedOutcome.passed
                      ? 'bg-white text-black'
                      : 'bg-red-500 text-white'
                  }`}
                >
                  {submittedOutcome.passed ? "O'tdi ✓" : "Yiqildi (< 70%)"}
                </div>
              </div>

              {!submittedOutcome.passed && (
                <div className="space-y-1.5 text-xs text-red-100 font-semibold border-t border-red-400/30 pt-3">
                  {submittedOutcome.topicWrong.length > 0 && (
                    <p>• Siz bu mavzuda xato qildingiz, qayta o'rganing</p>
                  )}
                  {submittedOutcome.vocabWrong.length > 0 && (
                    <p>
                      • Lug'atdan {submittedOutcome.vocabWrong.length} ta xato, qayta yodlang,
                      aks holda imtihondan yiqilasiz
                    </p>
                  )}
                </div>
              )}

              {submittedOutcome.topicWrong.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  <div className="text-xs font-bold text-white/80">
                    Xato qilingan mavzu savollari ({submittedOutcome.topicWrong.length}):
                  </div>
                  <ul className="space-y-1 text-xs text-white/75 list-disc list-inside">
                    {submittedOutcome.topicWrong.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {submittedOutcome.vocabWrong.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  <div className="text-xs font-bold text-white/80">
                    Xato qilingan lug'at ({submittedOutcome.vocabWrong.length}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {submittedOutcome.vocabWrong.map((vw, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-black/40 border border-white/15 text-[11px] text-white"
                      >
                        {vw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleRetakeTest}
                className="w-full min-h-[46px] rounded-full bg-white text-black text-sm font-extrabold flex items-center justify-center gap-2 hover:bg-white/90 active:scale-[0.98] transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Testni qayta topshirish</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl ios-glass-subtle px-4 py-3 flex items-center justify-between text-xs">
                <span className="text-white/75">
                  Jami: <strong className="text-white">{questions.length} savol</strong> (10 mavzu + 10 lug'at)
                </span>
                <span className="font-mono-nums font-bold text-white">
                  {Object.keys(selectedAnswers).length}/{questions.length}
                </span>
              </div>

              {questions.map((q, qIdx) => {
                const chosen = selectedAnswers[q.id];
                return (
                  <div
                    key={q.id}
                    data-testid="course-test-question"
                    className="rounded-3xl ios-glass-card p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-extrabold text-white leading-relaxed">
                        {qIdx + 1}. {q.prompt}
                      </div>
                      <span className="text-[10px] font-mono-nums uppercase px-2 py-0.5 rounded-full bg-white/10 text-white/70 shrink-0">
                        {q.kind === 'topic' ? 'Mavzu' : "Lug'at"}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {q.options.map((opt) => {
                        const isSelected = chosen === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setSelectedAnswers((prev) => ({ ...prev, [q.id]: opt }))
                            }
                            className={`w-full min-h-[44px] px-3.5 py-2 rounded-2xl text-left text-xs font-semibold transition cursor-pointer border ${
                              isSelected
                                ? 'bg-white text-black border-white font-bold'
                                : 'ios-glass-subtle text-white/90 hover:border-white/35'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={handleSubmitTest}
                disabled={Object.keys(selectedAnswers).length < questions.length}
                className="w-full min-h-[48px] rounded-full bg-white text-black text-sm font-extrabold hover:bg-white/90 active:scale-[0.98] transition cursor-pointer disabled:opacity-45"
              >
                {Object.keys(selectedAnswers).length < questions.length
                  ? `Barcha savollarga javob bering (${Object.keys(selectedAnswers).length}/${questions.length})`
                  : 'Testni yakunlash va tekshirish'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
