import type { TraceStep } from '@pyquest/runtime';
import { describe, expect, test } from 'vitest';
import {
  asCells,
  boxOrder,
  callText,
  changedAt,
  changedCells,
  formatVal,
  paramsOf,
  parseArg,
  sameVal,
} from './values';

describe('values in the replay', () => {
  test('as Python prints them', () => {
    expect(formatVal(3)).toBe('3');
    expect(formatVal(true)).toBe('True');
    expect(formatVal(null)).toBe('None');
    expect(formatVal('ab')).toBe('"ab"');
    expect(formatVal([1, [2, 'x']])).toBe('[1, [2, "x"]]');
    expect(formatVal({ repr: "{'a': 1}" })).toBe("{'a': 1}");
    expect(callText('sum_to', [3, false])).toBe('sum_to(3, False)');
  });

  const steps: TraceStep[] = [
    { line: 2, fn: 'f', vars: { n: 3 } },
    { line: 3, fn: 'f', vars: { n: 3, s: 0 } },
    { line: 4, fn: 'f', vars: { n: 3, s: 0, i: 1 } },
    { line: 3, fn: 'f', vars: { n: 3, s: 1, i: 1 } },
  ];

  test('what changed since the step before', () => {
    expect([...changedAt(steps, 0)]).toEqual(['n']);
    expect([...changedAt(steps, 1)]).toEqual(['s']);
    expect([...changedAt(steps, 3)]).toEqual(['s']);
  });

  test('boxes keep the order the variables first appear in', () => {
    expect(boxOrder(steps)).toEqual(['n', 's', 'i']);
  });
});

describe('🧪 what the child types', () => {
  test('parameters of the function', () => {
    expect(paramsOf('def f(a, b=2):\n    pass', 'f')).toEqual(['a', 'b']);
    expect(paramsOf('def f():\n    pass', 'f')).toEqual([]);
  });

  test('numbers, True/False, words, lists; anything else is not a value', () => {
    expect(parseArg(' 12 ')).toBe(12);
    expect(parseArg('-2.5')).toBe(-2.5);
    expect(parseArg('True')).toBe(true);
    expect(parseArg("'mèo'")).toBe('mèo');
    expect(parseArg('[1, 2, True]')).toEqual([1, 2, true]);
    expect(parseArg('mèo')).toBeUndefined();
    expect(parseArg('')).toBeUndefined();
    expect(parseArg('[1,')).toBeUndefined();
  });
});

describe('the replay compares like the grading', () => {
  test('numbers within 1e-9, True is not 1, lists item by item, nothing is never right', () => {
    expect(sameVal(0.1 + 0.2, 0.3)).toBe(true);
    expect(sameVal(6, 6)).toBe(true);
    expect(sameVal(true, 1)).toBe(false);
    expect(sameVal([1, [2, 3]], [1, [2, 3]])).toBe(true);
    expect(sameVal([1, 2], [1, 3])).toBe(false);
    expect(sameVal('Giỏi', 'Giỏi')).toBe(true);
    expect(sameVal(undefined, undefined)).toBe(false);
    expect(sameVal(null, null)).toBe(true);
  });
});

describe('Cấp 2 · dãy ô', () => {
  test('a list or a word is a row of cells; a long one or anything else is not', () => {
    expect(asCells([3, 1, 4])).toEqual([3, 1, 4]);
    expect(asCells('mèo')).toEqual(['m', 'è', 'o']);
    expect(asCells([])).toEqual([]);
    expect(asCells(7)).toBeNull();
    expect(asCells(undefined)).toBeNull();
    expect(asCells(Array.from({ length: 31 }, (_, i) => i))).toBeNull();
  });

  test('the cells that changed since the step before: a new cell counts, a whole new list does not flash', () => {
    const at = (xs: unknown): TraceStep => ({ line: 1, fn: 'f', vars: { xs: xs as number[] } });
    const steps = [at([1, 2]), at([1, 5]), at([1, 5, 7]), at([1, 5, 7])];
    expect([...changedCells(steps, 1, 'xs')]).toEqual([1]);
    expect([...changedCells(steps, 2, 'xs')]).toEqual([2]);
    expect([...changedCells(steps, 3, 'xs')]).toEqual([]);
    expect([...changedCells(steps, 0, 'xs')]).toEqual([]);
  });
});
