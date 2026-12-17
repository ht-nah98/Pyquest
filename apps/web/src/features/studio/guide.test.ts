import type { StudioGuide } from '@pyquest/content-schema';
import { describe, expect, test } from 'vitest';
import { clampStep, guideLength, modelCode, PASS, passed, stageOf } from './guide';

const g: StudioGuide = {
  id: 'nha',
  title: '🏠 Ngôi nhà',
  level: 1,
  idea: 'Tách vật thành hình khối',
  start: 'S',
  look: 'Nhìn.',
  steps: [
    { text: 'Một.', hint: 'h1', code: 'C1' },
    { text: 'Hai.', hint: 'h2', code: 'C2' },
    { text: 'Ba.', hint: 'h3', code: 'C3' },
  ],
  finale: 'Đổi.',
};

describe('🪜 guide steps', () => {
  test('a guide has the look step, its steps, then the free last step', () => {
    expect(guideLength(g)).toBe(5);
    expect(stageOf(g, 0)).toEqual({ kind: 'look' });
    expect(stageOf(g, 1)).toEqual({ kind: 'step', index: 0 });
    expect(stageOf(g, 3)).toEqual({ kind: 'step', index: 2 });
    expect(stageOf(g, 4)).toEqual({ kind: 'finale' });
  });

  test('a saved step out of range (no step yet, a shorter guide) is brought back in', () => {
    expect(clampStep(g, undefined)).toBe(0);
    expect(clampStep(g, -2)).toBe(0);
    expect(clampStep(g, 9)).toBe(4);
    expect(clampStep(g, 2.7)).toBe(2);
  });

  test('the model of a step is its code; before it, the step before or the start; look and finale show all', () => {
    expect(modelCode(g, 0)).toEqual({ now: 'C3', before: 'S' });
    expect(modelCode(g, 1)).toEqual({ now: 'C1', before: 'S' });
    expect(modelCode(g, 3)).toEqual({ now: 'C3', before: 'C2' });
    expect(modelCode(g, 4)).toEqual({ now: 'C3', before: 'S' });
  });

  test('✓ from 70%', () => {
    expect(PASS).toBe(70);
    expect(passed(69)).toBe(false);
    expect(passed(70)).toBe(true);
  });
});
