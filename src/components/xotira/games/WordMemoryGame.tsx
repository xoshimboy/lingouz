import React, { useMemo, useState } from 'react';
import { COURSES } from '../../../data/courses';
import { WORDS } from '../../../data/words';
import { useCourseStore } from '../../../store/useCourseStore';
import type { MemoryGameComponentProps } from '../memoryGameTypes';

const UZ_WORDS_POOL = [
  'olma', 'kitob', 'daryo', 'bulut', 'soat', 'kalit', 'ko‘prik', 'bog‘',
  'oyna', 'chiroq', 'yulduz', 'shamol', 'qalam', 'daftar', 'kemа', 'tog‘',
  'gilam', 'stul', 'oy', 'quyosh', 'gul', 'daraxt', 'velosiped', 'poezd',
];

export const WordMemoryGame: React.FC<MemoryGameComponentProps> = ({ session }) => {
  const targetCount =
    session.difficulty === 'easy' ? 5 : session.difficulty === 'hard' ? 12 : 8;
  const progressByKey = useCourseStore((s) => s.progressByKey);
  const [englishMode, setEnglishMode] = useState(false);
  const [phase, setPhase] = useState<'study' | 'recall'>('study');
  const [selected, setSelected] = useState<string[]>([]);

  const englishLessonPool = useMemo(() => {
    const completedLessonIds = new Set(
      Object.values(progressByKey)
        .filter((p) => p.watched || p.vocabKnown.length > 0)
        .map((p) => p.lessonId)
    );
    const englishCourse = COURSES.find((c) => c.id === 'ingliz-tili');
    const fromCompleted: string[] = [];
    if (englishCourse) {
      for (const l of englishCourse.lessons) {
        if (completedLessonIds.has(l.id)) {
          l.vocab.forEach((v) => fromCompleted.push(`${v.term} (${v.translation})`));
        }
      }
    }
    if (fromCompleted.length >= targetCount * 2) return fromCompleted;
    return WORDS.map((w) => `${w.en} (${w.uz})`);
  }, [progressByKey, targetCount]);

  const { studyWords, mixedOptions } = useMemo(() => {
    const source = englishMode ? englishLessonPool : UZ_WORDS_POOL;
    const shuffled = [...source].sort(() => Math.random() - 0.5);
    const study = shuffled.slice(0, targetCount);
    const distractors = shuffled.slice(targetCount, targetCount * 2);
    const mixed = [...study, ...distractors].sort(() => Math.random() - 0.5);
    return { studyWords: study, mixedOptions: mixed };
  }, [englishLessonPool, englishMode, targetCount]);

  const toggleWord = (word: string) => {
    if (phase !== 'recall' || session.isPaused) return;
    setSelected((prev) =>
      prev.includes(word) ? prev.filter((w) => w !== word) : [...prev, word]
    );
  };

  const handleSubmit = () => {
    if (phase !== 'recall') return;
    let correctHits = 0;
    for (const w of studyWords) {
      if (selected.includes(w)) {
        correctHits += 1;
        session.registerCorrect(90);
      } else {
        session.registerWrong(
          {
            prompt: "O'tkazib yuborilgan so'z",
            userAnswer: 'Tanlanmadi',
            correctAnswer: w,
          },
          false
        );
      }
    }
    const falsePositives = selected.filter((w) => !studyWords.includes(w));
    for (const fp of falsePositives) {
      session.registerWrong(
        {
          prompt: "Ro'yxatda bo'lmagan so'z",
          userAnswer: fp,
          correctAnswer: "Oldingi ro'yxatda yo'q edi",
        },
        true
      );
    }
    session.setProgress(1, 1);
    session.completeGame({
      correctCount: correctHits,
      totalCount: studyWords.length + falsePositives.length,
      stageReached: Math.max(1, Math.round((correctHits / studyWords.length) * 5)),
    });
  };

  return (
    <div className="ios-glass-card rounded-3xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-white">
          {phase === 'study'
            ? `${targetCount} ta so‘zni eslab qoling`
            : `Ko‘rganlaringizni belgilang (${selected.length}/${targetCount})`}
        </span>
        {phase === 'study' && (
          <button
            type="button"
            onClick={() => {
              setEnglishMode((v) => !v);
              setSelected([]);
            }}
            className={`min-h-[36px] px-3 rounded-full text-[11px] font-bold transition cursor-pointer ${
              englishMode
                ? 'bg-white text-black'
                : 'ios-glass-subtle text-white/80'
            }`}
          >
            {englishMode ? "Ingliz so'zlari: Yoqilgan" : "Ingliz so'zlari rejimi"}
          </button>
        )}
      </div>

      {phase === 'study' ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            {studyWords.map((word) => (
              <div
                key={word}
                className="ios-glass-subtle rounded-2xl px-3 py-3 text-center text-sm font-bold text-white"
              >
                {word}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPhase('recall')}
            className="w-full min-h-[48px] rounded-full bg-white text-black font-extrabold text-sm cursor-pointer active:scale-[0.98] transition"
          >
            Eslab qoldim, tekshirishga o‘tish
          </button>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            {mixedOptions.map((word) => {
              const active = selected.includes(word);
              return (
                <button
                  key={word}
                  type="button"
                  onClick={() => toggleWord(word)}
                  aria-pressed={active}
                  className={`min-h-[48px] rounded-2xl px-3 py-2 text-sm font-bold transition cursor-pointer ${
                    active
                      ? 'bg-white text-black shadow-[0_0_16px_rgba(255,255,255,0.45)]'
                      : 'ios-glass-subtle text-white/85 hover:text-white'
                  }`}
                >
                  {word}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={selected.length === 0}
            className="w-full min-h-[48px] rounded-full bg-white text-black font-extrabold text-sm disabled:opacity-40 cursor-pointer"
          >
            Javobni tekshirish
          </button>
        </>
      )}
    </div>
  );
};
