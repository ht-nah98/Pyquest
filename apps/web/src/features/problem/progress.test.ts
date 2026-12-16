import type { Problem } from '@pyquest/content-schema';
import { describe, expect, test } from 'vitest';
import { isProblemOpen, pickProblem, requiredDone } from './progress';

const p = (id: string, level: 1 | 2 | 3) => ({ id, level }) as Problem;
const ALL = [p('a', 1), p('b', 2), p('c', 3), p('d', 1)];

describe('problem order (3★ never blocks)', () => {
  test('the first is open; the next opens when the ones before are done', () => {
    expect(isProblemOpen(ALL, [], 0)).toBe(true);
    expect(isProblemOpen(ALL, [], 1)).toBe(false);
    expect(isProblemOpen(ALL, ['a'], 1)).toBe(true);
  });

  test('a challenge opens in its turn, and the one after it does not wait for it', () => {
    expect(isProblemOpen(ALL, ['a', 'b'], 2)).toBe(true);
    expect(isProblemOpen(ALL, ['a', 'b'], 3)).toBe(true);
    expect(isProblemOpen(ALL, ['a'], 3)).toBe(false);
  });

  test('the code step is done without the challenges', () => {
    expect(requiredDone(ALL, ['a', 'b'])).toBe(false);
    expect(requiredDone(ALL, ['a', 'b', 'd'])).toBe(true);
  });

  test('pick: a closed request falls back to the first open problem not done', () => {
    expect(pickProblem(ALL, { exercisesDone: ['a'] }, 'd', false).id).toBe('b');
    expect(pickProblem(ALL, { exercisesDone: ['a'] }, 'd', true).id).toBe('d');
    expect(pickProblem(ALL, { exercisesDone: [], exercise: 'a' }, undefined, false).id).toBe('a');
    // The one open last time is closed now (the coach changed the lesson): the first open one instead.
    expect(pickProblem(ALL, { exercisesDone: [], exercise: 'd' }, undefined, false).id).toBe('a');
  });
});
