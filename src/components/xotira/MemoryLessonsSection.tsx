import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, ChevronRight, Clock, Sparkles } from 'lucide-react';
import { Emoji } from '../Emoji';
import { submitMemoryLessonQuiz } from '../../lib/apiClient';
import { useLingoStore } from '../../store/useLingoStore';
import type { MemoryLesson } from '../../types/memory';

interface MemoryLessonsSectionProps {
  lessons: MemoryLesson[];
  completedLessonIds: string[];
  lessonScores: Record<string, number>;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={keyIdx++} className="font-bold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={keyIdx++} className="italic text-white/90">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={keyIdx++}
          className="px-1.5 py-0.5 rounded-md bg-white/10 text-white font-mono-nums text-[12px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

const SafeMarkdown: React.FC<{ markdown: string }> = ({ markdown }) => {
  const lines = markdown.split('\n');
  return (
    <div className="space-y-2.5 text-sm text-white/80 leading-relaxed">
      {lines.map((raw, idx) => {
        const line = raw.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (line.startsWith('## ')) {
          return (
            <h3 key={idx} className="text-base font-extrabold text-white pt-2">
              {line.slice(3)}
            </h3>
          );
        }
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-sm font-bold text-white pt-1.5">
              {line.slice(4)}
            </h4>
          );
        }
        if (line.startsWith('> ')) {
          return (
            <blockquote
              key={idx}
              className="ios-glass-subtle rounded-2xl px-4 py-3 border-l-2 border-white/60 text-white/90 text-xs italic"
            >
              {renderInlineMarkdown(line.slice(2))}
            </blockquote>
          );
        }
        if (line.startsWith('- ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-white/50 mt-0.5">•</span>
              <span>{renderInlineMarkdown(line.slice(2))}</span>
            </div>
          );
        }
        if (/^\d+\.\s/.test(line)) {
          const dotIdx = line.indexOf('.');
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-white font-mono-nums font-bold text-xs mt-0.5">
                {line.slice(0, dotIdx + 1)}
              </span>
              <span>{renderInlineMarkdown(line.slice(dotIdx + 2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineMarkdown(line)}</p>;
      })}
    </div>
  );
};

export const MemoryLessonsSection: React.FC<MemoryLessonsSectionProps> = ({
  lessons,
  completedLessonIds,
  lessonScores,
}) => {
  const token = useLingoStore((s) => s.serverMeta.token);
  const applyMemoryServerFinish = useLingoStore((s) => s.applyMemoryServerFinish);
  const currentStats = useLingoStore((s) => s.memoryStats);

  const [activeLesson, setActiveLesson] = useState<MemoryLesson | null>(null);
  const [drillDone, setDrillDone] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<{
    passed: boolean;
    correctCount: number;
    totalCount: number;
    scorePct: number;
    xpAwarded: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const openLesson = (lesson: MemoryLesson) => {
    setActiveLesson(lesson);
    setDrillDone(false);
    setAnswers({});
    setQuizResult(null);
  };

  const handleSubmitQuiz = async () => {
    if (!activeLesson || submitting) return;
    const answerList = activeLesson.quiz.map((_, i) => answers[i] ?? -1);
    if (answerList.some((a) => a < 0)) return;
    setSubmitting(true);

    try {
      if (token) {
        const res = await submitMemoryLessonQuiz(token, activeLesson.id, answerList);
        if (res) {
          setQuizResult(res);
          return;
        }
      }
      // Offline / fallback grading
      let correctCount = 0;
      activeLesson.quiz.forEach((q, idx) => {
        if (answerList[idx] === q.correctIndex) correctCount += 1;
      });
      const totalCount = Math.max(1, activeLesson.quiz.length);
      const scorePct = Math.round((correctCount / totalCount) * 100);
      const passed = correctCount >= Math.ceil(totalCount * 0.66);
      const nextCompleted = passed && !completedLessonIds.includes(activeLesson.id)
        ? [...completedLessonIds, activeLesson.id]
        : completedLessonIds;

      applyMemoryServerFinish({
        stats: {
          ...currentStats,
          completedLessonIds: nextCompleted,
          lessonScores: {
            ...lessonScores,
            [activeLesson.id]: Math.max(lessonScores[activeLesson.id] || 0, scorePct),
          },
        },
      });
      setQuizResult({ passed, correctCount, totalCount, scorePct, xpAwarded: passed ? 35 : 0 });
    } finally {
      setSubmitting(false);
    }
  };

  if (activeLesson) {
    const allAnswered = activeLesson.quiz.every((_, idx) => typeof answers[idx] === 'number');
    return (
      <section className="ios-glass-card rounded-3xl p-5 space-y-5" aria-label={activeLesson.title}>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveLesson(null)}
            className="min-h-[44px] px-3.5 rounded-full ios-glass-subtle text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={2} />
            <span>Darslar</span>
          </button>
          <span className="text-xs text-white/65 inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" strokeWidth={2} />
            <span>{activeLesson.durationMin} daq</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl ios-glass-subtle flex items-center justify-center text-2xl shrink-0">
            <Emoji symbol={activeLesson.emoji} fontOnly />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-white">{activeLesson.title}</h3>
            <p className="text-xs text-white/65">{activeLesson.summary}</p>
          </div>
        </div>

        <SafeMarkdown markdown={activeLesson.contentMd} />

        {/* Interactive Mini-Drill */}
        <div className="ios-glass-subtle rounded-2xl p-4 space-y-3 border border-white/15">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" strokeWidth={2} />
              <span>Interaktiv mashq</span>
            </span>
            {drillDone && (
              <span className="text-xs font-bold text-white inline-flex items-center gap-1">
                <Emoji symbol="✅" fontOnly /> Bajarildi
              </span>
            )}
          </div>
          <p className="text-xs text-white/80 leading-relaxed">{activeLesson.drill.prompt}</p>
          <div className="flex flex-wrap gap-2">
            {activeLesson.drill.items.map((item, i) => (
              <div
                key={i}
                className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs font-bold text-white"
              >
                {item}
              </div>
            ))}
          </div>
          <p className="text-[11px] text-white/55">{activeLesson.drill.answerHint}</p>
          {!drillDone && (
            <button
              type="button"
              onClick={() => setDrillDone(true)}
              className="min-h-[44px] px-4 rounded-full bg-white text-black text-xs font-extrabold cursor-pointer"
            >
              Mashqni bajardim
            </button>
          )}
        </div>

        {/* 3-Question Mini-Test */}
        <div className="space-y-4 pt-2 border-t border-white/10">
          <h4 className="text-sm font-extrabold text-white">Mini-test (3 ta savol)</h4>
          {activeLesson.quiz.map((q, qIdx) => (
            <div key={q.id} className="ios-glass-subtle rounded-2xl p-4 space-y-2.5">
              <p className="text-xs font-bold text-white">
                {qIdx + 1}. {q.question}
              </p>
              <div className="space-y-1.5">
                {q.options.map((opt, oIdx) => {
                  const chosen = answers[qIdx] === oIdx;
                  const showOutcome = Boolean(quizResult);
                  const isCorrectOpt = q.correctIndex === oIdx;
                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={Boolean(quizResult)}
                      onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                      className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl text-left text-xs font-semibold transition cursor-pointer ${
                        showOutcome && isCorrectOpt
                          ? 'bg-white text-black font-bold'
                          : showOutcome && chosen && !isCorrectOpt
                          ? 'bg-red-500/25 border border-red-400 text-white'
                          : chosen
                          ? 'bg-white text-black font-bold'
                          : 'bg-white/[0.04] border border-white/10 text-white/85 hover:border-white/30'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {quizResult && q.explanation && (
                <p className="text-[11px] text-white/65 pt-1">{q.explanation}</p>
              )}
            </div>
          ))}

          {quizResult ? (
            <div className="ios-glass-subtle rounded-2xl p-4 text-center space-y-2 border border-white/25">
              <div className="text-base font-extrabold text-white">
                {quizResult.passed ? 'Dars muvaffaqiyatli tugatildi! ✅' : 'Qayta urinib ko‘ring'}
              </div>
              <p className="text-xs text-white/75 font-mono-nums">
                Natija: {quizResult.correctCount}/{quizResult.totalCount} ({quizResult.scorePct}%)
                {quizResult.xpAwarded > 0 ? ` · +${quizResult.xpAwarded} XP` : ''}
              </p>
              <button
                type="button"
                onClick={() => setActiveLesson(null)}
                className="min-h-[44px] px-5 rounded-full bg-white text-black text-xs font-extrabold cursor-pointer mt-1"
              >
                Barcha darslarga qaytish
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!allAnswered || submitting}
              onClick={() => void handleSubmitQuiz()}
              className="w-full min-h-[48px] rounded-full bg-white text-black font-extrabold text-sm disabled:opacity-40 cursor-pointer"
            >
              {submitting ? 'Tekshirilmoqda...' : 'Mini-testni yakunlash'}
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-3" aria-label="Xotira texnikalari">
      <div className="flex items-center justify-between px-0.5">
        <h2 className="text-base font-extrabold text-white flex items-center gap-2">
          <span>Xotira texnikalari</span>
          <Emoji symbol="📚" fontOnly />
        </h2>
        <span className="text-xs font-mono-nums text-white/60">
          {completedLessonIds.length}/{lessons.length} tugatilgan
        </span>
      </div>

      <div className="space-y-2.5">
        {lessons.map((lesson) => {
          const done = completedLessonIds.includes(lesson.id);
          const bestScore = lessonScores[lesson.id];
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => openLesson(lesson)}
              className="w-full ios-glass-card rounded-2xl p-4 text-left flex items-center justify-between gap-3 hover:border-white/30 active:scale-[0.99] transition cursor-pointer min-h-[68px]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl ios-glass-subtle flex items-center justify-center text-2xl shrink-0">
                  <Emoji symbol={lesson.emoji} fontOnly />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white flex items-center gap-1.5 truncate">
                    <span className="truncate">{lesson.title}</span>
                    {done && <CheckCircle2 className="w-4 h-4 text-white shrink-0" strokeWidth={2} />}
                  </div>
                  <p className="text-[11px] text-white/65 truncate mt-0.5">
                    {lesson.durationMin} daq · {bestScore ? `Test: ${bestScore}%` : lesson.summary}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-white/60 shrink-0" strokeWidth={2} />
            </button>
          );
        })}
      </div>
    </section>
  );
};
