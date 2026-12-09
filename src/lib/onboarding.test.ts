import test from 'node:test';
import assert from 'node:assert/strict';
import { getTopicsForCourses, ONBOARDING_COURSES } from './onboarding';

test('ONBOARDING_COURSES includes all 4 core directions', () => {
  assert.equal(ONBOARDING_COURSES.length, 4);
  assert.ok(ONBOARDING_COURSES.some((c) => c.label === 'Ingliz tili'));
});

test('getTopicsForCourses returns merged deduplicated topics for selected courses', () => {
  const topics = getTopicsForCourses(['Ingliz tili', 'Mobilografiya']);
  assert.ok(topics.includes('Noldan boshlayman'));
  assert.ok(topics.includes('Grammatika'));
  assert.ok(topics.includes('Kamera sozlamalari'));
  assert.equal(topics.includes('Excel jadvallar'), false);
});
