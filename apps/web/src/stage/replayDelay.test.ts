import { expect, test } from 'vitest';
import { replayDelay, turtleDelay } from './replayDelay';

test('short programs replay at 30 ms per drawing, long ones fit in 3 s', () => {
  expect(replayDelay(10)).toBe(30);
  expect(replayDelay(100)).toBe(30);
  expect(replayDelay(5000) * 5000).toBeLessThanOrEqual(3000);
  expect(replayDelay(0)).toBe(30);
});

test('the turtle walks 120 ms a step so the child can follow it, a long walk fits in 8 s', () => {
  expect(turtleDelay(10)).toBe(120);
  expect(turtleDelay(400) * 400).toBeLessThanOrEqual(8000);
  expect(turtleDelay(0)).toBe(120);
});
