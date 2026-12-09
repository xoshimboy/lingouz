import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_MEMORY_GAMES } from '../data/memorySeed';
import {
  computeMemoryScore,
  computeMemoryScoreGrowth,
  computeMemoryTypeBreakdown,
  evaluateMemoryFinish,
  getDailyMemoryPlan,
  nextAdaptiveDifficulty,
} from './memoryLogic';
import type { MemoryResultItem } from '../types/memory';

function makeResult(overrides: Partial<MemoryResultItem> = {}): MemoryResultItem {
  return {
    id: `mr-${Math.random().toString(36).slice(2)}`,
    userId: 'u1',
    gameId: 'memory-match',
    difficulty: 'medium',
    memoryType: 'visual',
    score: 800,
    accuracy: 88,
    durationSec: 32,
    heartsLeft: 2,
    stageReached: 4,
    won: true,
    stars: 2,
    xpEarned: 60,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

test('evaluateMemoryFinish enforces win rule (>=60% & heartsLeft > 0) and stars', () => {
  const winPerfect = evaluateMemoryFinish({
    difficulty: 'hard',
    correctCount: 10,
    totalCount: 10,
    heartsLeft: 3,
    durationSec: 25,
    stageReached: 5,
  });
  assert.equal(winPerfect.won, true);
  assert.equal(winPerfect.accuracy, 100);
  assert.equal(winPerfect.stars, 3);
  assert.ok(winPerfect.xpEarned > 0);

  const lostNoHearts = evaluateMemoryFinish({
    difficulty: 'easy',
    correctCount: 8,
    totalCount: 10,
    heartsLeft: 0,
    durationSec: 30,
    stageReached: 2,
  });
  assert.equal(lostNoHearts.won, false);
  assert.equal(lostNoHearts.stars, 0);

  const lostLowAccuracy = evaluateMemoryFinish({
    difficulty: 'medium',
    correctCount: 5,
    totalCount: 10,
    heartsLeft: 2,
    durationSec: 40,
    stageReached: 2,
  });
  assert.equal(lostLowAccuracy.won, false);
  assert.equal(lostLowAccuracy.accuracy, 50);
});

test('computeMemoryScore scales 0..1000 with accuracy, variety and count', () => {
  assert.equal(computeMemoryScore([]), 0);

  const single = computeMemoryScore([makeResult({ accuracy: 90 })]);
  assert.ok(single > 0 && single < 1000);

  const rich = Array.from({ length: 12 }, (_, idx) => {
    const types = ['visual', 'auditory', 'working', 'numbers', 'words'] as const;
    return makeResult({
      accuracy: 95,
      difficulty: 'hard',
      memoryType: types[idx % types.length],
    });
  });
  const richScore = computeMemoryScore(rich);
  assert.ok(richScore >= 850 && richScore <= 1000);
});

test('getDailyMemoryPlan picks 3 distinct memory types and marks completions', () => {
  const plan1 = getDailyMemoryPlan('2026-12-09', INITIAL_MEMORY_GAMES, []);
  assert.equal(plan1.items.length, 3);
  assert.equal(new Set(plan1.items.map((i) => i.memoryType)).size, 3);
  assert.equal(plan1.completedAll, false);

  const doneResults = plan1.items.map((item) =>
    makeResult({ gameId: item.gameId, memoryType: item.memoryType })
  );
  const planDone = getDailyMemoryPlan('2026-12-09', INITIAL_MEMORY_GAMES, doneResults);
  assert.equal(planDone.completedAll, true);
  assert.ok(planDone.items.every((i) => i.completed));
});

test('nextAdaptiveDifficulty steps up on 2 strong wins and down on 2 losses', () => {
  const twoWins = [
    makeResult({ won: true, accuracy: 92 }),
    makeResult({ won: true, accuracy: 88 }),
  ];
  assert.equal(nextAdaptiveDifficulty(twoWins, 'easy'), 'medium');
  assert.equal(nextAdaptiveDifficulty(twoWins, 'medium'), 'hard');
  assert.equal(nextAdaptiveDifficulty(twoWins, 'hard'), 'hard');

  const twoLosses = [
    makeResult({ won: false, accuracy: 40 }),
    makeResult({ won: false, accuracy: 55 }),
  ];
  assert.equal(nextAdaptiveDifficulty(twoLosses, 'hard'), 'medium');
  assert.equal(nextAdaptiveDifficulty(twoLosses, 'medium'), 'easy');
  assert.equal(nextAdaptiveDifficulty(twoLosses, 'easy'), 'easy');
});

test('computeMemoryTypeBreakdown and growth work cleanly', () => {
  const now = Date.now();
  const prev = makeResult({
    memoryType: 'numbers',
    accuracy: 65,
    difficulty: 'easy',
    createdAt: new Date(now - 9 * 86400_000).toISOString(),
  });
  const curr = makeResult({
    memoryType: 'numbers',
    accuracy: 95,
    difficulty: 'hard',
    createdAt: new Date(now - 1 * 86400_000).toISOString(),
  });
  const growth = computeMemoryScoreGrowth([curr, prev], now);
  assert.ok(growth > 0);

  const breakdown = computeMemoryTypeBreakdown([curr]);
  assert.equal(breakdown.length, 5);
  const numEntry = breakdown.find((b) => b.type === 'numbers');
  assert.equal(numEntry?.played, 1);
  assert.equal(numEntry?.avgAccuracy, 95);
});
