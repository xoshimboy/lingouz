import type {
  CourseId,
  CourseLesson,
  CourseLessonProgressRecord,
  CourseMeta,
  CourseTestAttemptRecord,
  CourseTopicQuestion,
  CourseVocabItem,
  ShuffledTestQuestion,
} from '../types/courses';

function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildLessonTestQuestions(
  course: CourseMeta,
  lesson: CourseLesson
): ShuffledTestQuestion[] {
  // 1. 10 topic questions from this lesson
  const topicSource: CourseTopicQuestion[] = lesson.topicQuestions.slice(0, 10);
  const topicQuestions: ShuffledTestQuestion[] = topicSource.map((tq) => {
    const correctAnswer = tq.options[tq.correctIndex] ?? tq.options[0];
    return {
      id: `topic-${tq.id}`,
      kind: 'topic',
      prompt: tq.question,
      options: shuffleArray(tq.options),
      correctAnswer,
    };
  });

  // 2. 10 vocabulary questions from this lesson (topped up from earlier unlocked/existing lessons if < 10)
  const seenTerms = new Set<string>();
  const targetVocab: CourseVocabItem[] = [];

  for (const v of lesson.vocab) {
    const key = v.term.toLowerCase();
    if (!seenTerms.has(key)) {
      seenTerms.add(key);
      targetVocab.push(v);
    }
  }

  // Pull from earlier lessons (closest backward first, then forward if needed)
  if (targetVocab.length < 10) {
    const earlier = course.lessons
      .filter((l) => l.number < lesson.number)
      .sort((a, b) => b.number - a.number);
    for (const prev of earlier) {
      for (const v of prev.vocab) {
        const key = v.term.toLowerCase();
        if (!seenTerms.has(key)) {
          seenTerms.add(key);
          targetVocab.push(v);
          if (targetVocab.length >= 10) break;
        }
      }
      if (targetVocab.length >= 10) break;
    }
  }

  if (targetVocab.length < 10) {
    for (const other of course.lessons) {
      for (const v of other.vocab) {
        const key = v.term.toLowerCase();
        if (!seenTerms.has(key)) {
          seenTerms.add(key);
          targetVocab.push(v);
          if (targetVocab.length >= 10) break;
        }
      }
      if (targetVocab.length >= 10) break;
    }
  }

  const allCourseVocab: CourseVocabItem[] = [];
  const allTranslations = new Set<string>();
  for (const l of course.lessons) {
    for (const v of l.vocab) {
      if (!allTranslations.has(v.translation)) {
        allTranslations.add(v.translation);
        allCourseVocab.push(v);
      }
    }
  }

  const vocabQuestions: ShuffledTestQuestion[] = targetVocab.slice(0, 10).map((item, idx) => {
    const distractorPool = shuffleArray(
      allCourseVocab
        .filter((candidate) => candidate.translation !== item.translation)
        .map((candidate) => candidate.translation)
    ).slice(0, 3);

    while (distractorPool.length < 3) {
      distractorPool.push(`Variant ${distractorPool.length + 1}`);
    }

    const options = shuffleArray([item.translation, ...distractorPool]);
    return {
      id: `vocab-${lesson.number}-${idx}-${item.term}`,
      kind: 'vocab',
      prompt: `"${item.term}" so'zining to'g'ri tarjimasi qaysi?`,
      options,
      correctAnswer: item.translation,
      vocabTermKey: `${item.term} = ${item.translation}`,
    };
  });

  // Return 20 shuffled questions (or all available if tiny course)
  return shuffleArray([...topicQuestions, ...vocabQuestions]);
}

export interface GradedTestOutcome {
  score: number;
  passed: boolean;
  correctCount: number;
  totalCount: number;
  topicWrong: string[];
  vocabWrong: string[];
}

export function gradeLessonTest(
  questions: ShuffledTestQuestion[],
  selectedAnswers: Record<string, string>
): GradedTestOutcome {
  let correctCount = 0;
  const topicWrong: string[] = [];
  const vocabWrong: string[] = [];

  for (const q of questions) {
    const chosen = selectedAnswers[q.id];
    if (chosen === q.correctAnswer) {
      correctCount += 1;
    } else if (q.kind === 'topic') {
      topicWrong.push(q.prompt);
    } else {
      vocabWrong.push(q.vocabTermKey || q.prompt);
    }
  }

  const totalCount = Math.max(1, questions.length);
  const score = Math.round((correctCount / totalCount) * 100);
  return {
    score,
    passed: score >= 70,
    correctCount,
    totalCount,
    topicWrong,
    vocabWrong,
  };
}

export interface LessonHealthSummary {
  courseId: CourseId;
  courseTitle: string;
  lessonId: string;
  lessonNumber: number;
  lessonTitle: string;
  latestScore: number | null;
  bestScore: number | null;
  passed: boolean;
  isWeak: boolean; // True when latest attempt < 70% OR has unfixed mistakes on latest attempt
  topicWrong: string[];
  vocabWrong: string[];
  totalMistakes: number;
  attemptsCount: number;
  lastAttemptAt: string | null;
}

export interface PlatformStatsSummary {
  overallPassRate: number;
  passedLessonsCount: number;
  totalUnlockedLessons: number;
  watchedLessonsCount: number;
  courseSummaries: Array<{
    courseId: CourseId;
    title: string;
    totalLessons: number;
    unlockedLessons: number;
    passedLessons: number;
    watchedLessons: number;
    weakLessons: number;
    progressPct: number;
  }>;
  weakLessons: LessonHealthSummary[];
  attemptedLessons: LessonHealthSummary[];
}

export function computeCourseStats(
  courses: CourseMeta[],
  progressList: CourseLessonProgressRecord[],
  attempts: CourseTestAttemptRecord[]
): PlatformStatsSummary {
  const attemptsByKey = new Map<string, CourseTestAttemptRecord[]>();
  for (const att of attempts) {
    const key = `${att.courseId}:${att.lessonId}`;
    const arr = attemptsByKey.get(key) || [];
    arr.push(att);
    attemptsByKey.set(key, arr);
  }

  const progressByKey = new Map<string, CourseLessonProgressRecord>();
  for (const p of progressList) {
    progressByKey.set(`${p.courseId}:${p.lessonId}`, p);
  }

  let totalUnlockedLessons = 0;
  let passedLessonsCount = 0;
  let watchedLessonsCount = 0;

  const weakLessons: LessonHealthSummary[] = [];
  const attemptedLessons: LessonHealthSummary[] = [];

  const courseSummaries = courses.map((course) => {
    const unlocked = course.lessons.filter((l) => !l.locked);
    totalUnlockedLessons += unlocked.length;

    let coursePassed = 0;
    let courseWatched = 0;
    let courseWeak = 0;

    for (const lesson of unlocked) {
      const key = `${course.id}:${lesson.id}`;
      const prog = progressByKey.get(key);
      if (prog?.watched) {
        courseWatched += 1;
        watchedLessonsCount += 1;
      }

      const list = (attemptsByKey.get(key) || []).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      if (list.length === 0) continue;

      const latest = list[0];
      const bestScore = list.reduce((mx, a) => Math.max(mx, a.score), 0);
      const passed = latest.score >= 70;

      if (passed) {
        coursePassed += 1;
        passedLessonsCount += 1;
      }

      // Red warning vanishes once latest attempt passes (>= 70%)
      const totalMistakes = latest.topicWrong.length + latest.vocabWrong.length;
      const isWeak = !passed && totalMistakes > 0;
      const isFailed = !passed;

      if (isFailed) {
        courseWeak += 1;
      }

      const summary: LessonHealthSummary = {
        courseId: course.id,
        courseTitle: course.title,
        lessonId: lesson.id,
        lessonNumber: lesson.number,
        lessonTitle: lesson.title,
        latestScore: latest.score,
        bestScore,
        passed,
        isWeak: isFailed,
        topicWrong: latest.topicWrong,
        vocabWrong: latest.vocabWrong,
        totalMistakes: isWeak ? totalMistakes : !passed ? Math.max(1, totalMistakes) : 0,
        attemptsCount: list.length,
        lastAttemptAt: latest.createdAt,
      };

      attemptedLessons.push(summary);
      if (summary.isWeak) {
        weakLessons.push(summary);
      }
    }

    const progressPct =
      unlocked.length > 0
        ? Math.round((coursePassed / unlocked.length) * 100)
        : 0;

    return {
      courseId: course.id,
      title: course.title,
      totalLessons: course.lessons.length,
      unlockedLessons: unlocked.length,
      passedLessons: coursePassed,
      watchedLessons: courseWatched,
      weakLessons: courseWeak,
      progressPct,
    };
  });

  // Sort weak lessons by most mistakes descending, then lowest score
  weakLessons.sort((a, b) => {
    if (b.totalMistakes !== a.totalMistakes) return b.totalMistakes - a.totalMistakes;
    return (a.latestScore ?? 0) - (b.latestScore ?? 0);
  });

  // Sort attempted lessons newest first
  attemptedLessons.sort(
    (a, b) =>
      new Date(b.lastAttemptAt || 0).getTime() - new Date(a.lastAttemptAt || 0).getTime()
  );

  const overallPassRate =
    totalUnlockedLessons > 0
      ? Math.round((passedLessonsCount / totalUnlockedLessons) * 100)
      : 0;

  return {
    overallPassRate,
    passedLessonsCount,
    totalUnlockedLessons,
    watchedLessonsCount,
    courseSummaries,
    weakLessons,
    attemptedLessons,
  };
}
