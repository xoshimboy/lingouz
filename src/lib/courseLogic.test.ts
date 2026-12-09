import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, getCourseById } from '../data/courses';
import {
  buildLessonTestQuestions,
  computeCourseStats,
  gradeLessonTest,
} from './courseLogic';
import type { CourseLessonProgressRecord, CourseTestAttemptRecord } from '../types/courses';

test('COURSES catalog matches exact counts and sequential numbers', () => {
  assert.equal(COURSES.length, 4);

  const en = getCourseById('ingliz-tili');
  const capcut = getCourseById('capcut');
  const mob = getCourseById('mobilografiya');
  const pc = getCourseById('kompyuter');

  assert.ok(en);
  assert.ok(capcut);
  assert.ok(mob);
  assert.ok(pc);

  assert.equal(en.lessons.length, 101);
  assert.equal(en.lessons[0].number, 0);
  assert.equal(en.lessons[en.lessons.length - 1].number, 100);

  assert.equal(capcut.lessons.length, 39);
  assert.equal(capcut.lessons[0].number, 1);
  assert.equal(capcut.lessons[capcut.lessons.length - 1].number, 39);

  assert.equal(mob.lessons.length, 22);
  assert.equal(mob.lessons[0].number, 1);
  assert.equal(mob.lessons[mob.lessons.length - 1].number, 22);

  assert.equal(pc.lessons.length, 29);
  assert.equal(pc.lessons[0].number, 1);
  assert.equal(pc.lessons[pc.lessons.length - 1].number, 29);

  const total = COURSES.reduce((acc, c) => acc + c.lessons.length, 0);
  assert.equal(total, 191);
});

test('Locked English lessons are strictly 23, 32, 72, 90 with null videoId', () => {
  const en = getCourseById('ingliz-tili')!;
  const lockedNumbers = en.lessons.filter((l) => l.locked).map((l) => l.number);
  assert.deepEqual(lockedNumbers, [23, 32, 72, 90]);

  for (const lesson of en.lessons) {
    if ([23, 32, 72, 90].includes(lesson.number)) {
      assert.equal(lesson.locked, true);
      assert.equal(lesson.videoId, null);
    } else {
      assert.equal(lesson.locked, false);
      assert.ok(typeof lesson.videoId === 'string' && lesson.videoId.length >= 6);
    }
  }
});

test('Every unlocked lesson has konspekt (8-15), vocab, and 10 topic questions', () => {
  for (const course of COURSES) {
    for (const lesson of course.lessons) {
      assert.ok(lesson.konspekt.length >= 8 && lesson.konspekt.length <= 15, `${course.id}:${lesson.id} konspekt len ${lesson.konspekt.length}`);
      assert.ok(lesson.vocab.length >= 1, `${course.id}:${lesson.id} vocab empty`);
      assert.equal(lesson.topicQuestions.length, 10, `${course.id}:${lesson.id} topicQuestions len`);
      for (const q of lesson.topicQuestions) {
        assert.equal(q.options.length, 4);
        assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
      }
    }
  }
});

test('buildLessonTestQuestions returns 20 questions (10 topic + 10 vocab topped up)', () => {
  const en = getCourseById('ingliz-tili')!;
  const lesson5 = en.lessons[5];
  const questions = buildLessonTestQuestions(en, lesson5);

  assert.equal(questions.length, 20);
  assert.equal(questions.filter((q) => q.kind === 'topic').length, 10);
  assert.equal(questions.filter((q) => q.kind === 'vocab').length, 10);

  for (const q of questions) {
    assert.equal(q.options.length, 4);
    assert.ok(q.options.includes(q.correctAnswer));
  }
});

test('gradeLessonTest computes score, 70% pass threshold, and mistake lists', () => {
  const en = getCourseById('ingliz-tili')!;
  const questions = buildLessonTestQuestions(en, en.lessons[1]);

  // 14 correct = 70% -> pass
  const passAnswers: Record<string, string> = {};
  questions.forEach((q, idx) => {
    passAnswers[q.id] =
      idx < 14
        ? q.correctAnswer
        : q.options.find((o) => o !== q.correctAnswer) || 'wrong';
  });
  const passResult = gradeLessonTest(questions, passAnswers);
  assert.equal(passResult.score, 70);
  assert.equal(passResult.passed, true);
  assert.equal(passResult.topicWrong.length + passResult.vocabWrong.length, 6);

  // 13 correct = 65% -> fail
  const failAnswers: Record<string, string> = {};
  questions.forEach((q, idx) => {
    failAnswers[q.id] =
      idx < 13
        ? q.correctAnswer
        : q.options.find((o) => o !== q.correctAnswer) || 'wrong';
  });
  const failResult = gradeLessonTest(questions, failAnswers);
  assert.equal(failResult.score, 65);
  assert.equal(failResult.passed, false);
  assert.equal(failResult.topicWrong.length + failResult.vocabWrong.length, 7);
});

test('computeCourseStats flags weak lessons (<70%) sorted by mistakes and clears after >=70% retake', () => {
  const progress: CourseLessonProgressRecord[] = [
    {
      courseId: 'ingliz-tili',
      lessonId: '0',
      watched: true,
      vocabKnown: ['hello'],
      vocabUnknown: [],
      updatedAt: '2026-12-08T10:00:00.000Z',
    },
    {
      courseId: 'capcut',
      lessonId: '1',
      watched: true,
      vocabKnown: [],
      vocabUnknown: [],
      updatedAt: '2026-12-08T10:01:00.000Z',
    },
  ];

  const attempts: CourseTestAttemptRecord[] = [
    {
      id: 'att-1',
      courseId: 'ingliz-tili',
      lessonId: '0',
      score: 40,
      topicWrong: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5'],
      vocabWrong: ['hello = salom', 'bye = xayr', 'good = yaxshi', 'bad = yomon', 'yes = ha', 'no = yoq', 'ok = mayli'],
      createdAt: '2026-12-08T10:02:00.000Z',
    },
    {
      id: 'att-2',
      courseId: 'capcut',
      lessonId: '1',
      score: 55,
      topicWrong: ['Cap1', 'Cap2'],
      vocabWrong: ['cut = kesish'],
      createdAt: '2026-12-08T10:03:00.000Z',
    },
  ];

  const beforeRetake = computeCourseStats(COURSES, progress, attempts);
  assert.equal(beforeRetake.watchedLessonsCount, 2);
  assert.equal(beforeRetake.passedLessonsCount, 0);
  assert.equal(beforeRetake.weakLessons.length, 2);
  // Most mistakes first (12 vs 3)
  assert.equal(beforeRetake.weakLessons[0].courseId, 'ingliz-tili');
  assert.equal(beforeRetake.weakLessons[0].totalMistakes, 12);
  assert.equal(beforeRetake.weakLessons[1].courseId, 'capcut');
  assert.equal(beforeRetake.weakLessons[1].totalMistakes, 3);

  // Now retake ingliz-tili lesson 0 and pass with 85%
  const afterRetake = computeCourseStats(COURSES, progress, [
    ...attempts,
    {
      id: 'att-3',
      courseId: 'ingliz-tili',
      lessonId: '0',
      score: 85,
      topicWrong: ['Q1'],
      vocabWrong: ['yes = ha', 'no = yoq'],
      createdAt: '2026-12-08T10:05:00.000Z',
    },
  ]);

  assert.equal(afterRetake.passedLessonsCount, 1);
  assert.equal(afterRetake.weakLessons.length, 1);
  assert.equal(afterRetake.weakLessons[0].courseId, 'capcut');
});
