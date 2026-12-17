import type { DrawEvent } from '@pyquest/runtime';
import { describe, expect, test } from 'vitest';
import { isShape, shapeCenter, shapeLabel } from './parts';

describe('🪜 parts of a picture', () => {
  test('each shape has the word the child knows; the sky and sounds are not shapes', () => {
    const tri: DrawEvent = {
      t: 'polygon',
      points: [
        [0, 0],
        [10, 0],
        [0, 10],
      ],
      color: 'red',
    };
    const four: DrawEvent = {
      t: 'polygon',
      points: [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
      ],
      color: 'red',
    };
    expect(shapeLabel(tri)).toBe('tam giác');
    expect(shapeLabel(four)).toBe('đa giác');
    expect(shapeLabel({ t: 'rect', x: 0, y: 0, w: 1, h: 1, color: 'red' })).toBe('chữ nhật');
    expect(shapeLabel({ t: 'circle', x: 0, y: 0, r: 1, color: 'red' })).toBe('tròn');
    expect(isShape({ t: 'clear', color: 'white' })).toBe(false);
    expect(isShape({ t: 'sound', name: 'flap' })).toBe(false);
    expect(isShape(tri)).toBe(true);
  });

  test('a label sits in the middle of its shape', () => {
    expect(shapeCenter({ t: 'rect', x: 100, y: 200, w: 50, h: 20, color: 'red' })).toEqual({
      x: 125,
      y: 210,
    });
    expect(
      shapeCenter({
        t: 'polygon',
        points: [
          [0, 0],
          [30, 0],
          [0, 30],
        ],
        color: 'red',
      }),
    ).toEqual({ x: 10, y: 10 });
    expect(
      shapeCenter({ t: 'line', x1: 0, y1: 0, x2: 100, y2: 50, color: 'red', width: 3 }),
    ).toEqual({ x: 50, y: 25 });
    const arc = shapeCenter({
      t: 'arc',
      x: 0,
      y: 0,
      r: 10,
      start: 0,
      end: 180,
      color: 'red',
      width: 3,
    });
    expect(arc?.x).toBeCloseTo(0);
    expect(arc?.y).toBeCloseTo(10);
  });
});
