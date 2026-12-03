import type { RunResult } from '@pyquest/runtime';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { CallPanel, eventAsCall, familyOf } from './CallPanel';

const result: RunResult = {
  events: [
    { t: 'clear', color: 'skyblue' },
    { t: 'rect', x: 100, y: 310, w: 30, h: 20, color: 'red', by: 1 },
    { t: 'rect', x: 130, y: 314, w: 8, h: 8, color: 'orange', by: 1 },
  ],
  vars: {},
  stoppedByLimit: false,
  calls: [
    { id: 0, parent: null, name: 'flock', args: {}, line: 9 },
    { id: 1, parent: 0, name: 'draw_bird', args: { x: 100, y: 300 }, line: 7 },
  ],
};

test('each call shows its numbers and the library calls it made, nested under its caller', () => {
  render(<CallPanel result={result} from={0} picked={null} onPick={() => undefined} />);
  const rows = screen.getAllByTestId('call-row').map((r) => r.textContent);
  expect(rows).toEqual(['📞 flock()dòng 9', '📞 draw_bird(x=100, y=300)dòng 7']);
  expect(screen.getAllByTestId('call-leaf').map((l) => l.textContent)).toEqual([
    'draw_rect(100, 310, 30, 20, "red")',
    'draw_rect(130, 314, 8, 8, "orange")',
  ]);
});

test('picking a row reports the call; picking it again clears', () => {
  const onPick = vi.fn();
  const { rerender } = render(<CallPanel result={result} from={0} picked={null} onPick={onPick} />);
  fireEvent.click(screen.getAllByTestId('call-row')[1] as HTMLElement);
  expect(onPick).toHaveBeenLastCalledWith(result.calls[1]);
  rerender(<CallPanel result={result} from={0} picked={1} onPick={onPick} />);
  fireEvent.click(screen.getAllByTestId('call-row')[1] as HTMLElement);
  expect(onPick).toHaveBeenLastCalledWith(null);
});

test('no calls yet: a sentence says what will appear', () => {
  render(
    <CallPanel result={{ ...result, calls: [] }} from={0} picked={null} onPick={() => undefined} />,
  );
  expect(screen.getByTestId('calls-empty').textContent).toContain('def');
});

test('a call lights up with every call made inside it', () => {
  expect([...familyOf(result.calls, 0)]).toEqual([0, 1]);
  expect([...familyOf(result.calls, 1)]).toEqual([1]);
});

test('drawings read back as Python', () => {
  expect(eventAsCall({ t: 'map', x: 0, y: 30, cols: 2, rows: 1, cells: [0, -1, 0, 52] })).toBe(
    'draw_map([…], 0, 30)',
  );
  expect(eventAsCall({ t: 'sprite', sprite: 'pipe', x: 1, y: 2, frame: 0, flip: true })).toBe(
    'draw_image("images/pipe.png", 1, 2, flip=True)',
  );
  expect(eventAsCall({ t: 'circle', x: 300, y: 300, r: 50, color: 'gold' })).toBe(
    'draw_circle(300, 300, 50, "gold")',
  );
  expect(eventAsCall({ t: 'ellipse', x: 1, y: 2, w: 3, h: 4, color: 'none', border: 'red' })).toBe(
    'draw_ellipse(1, 2, 3, 4, None, border="red")',
  );
  expect(
    eventAsCall({ t: 'arc', x: 1, y: 2, r: 3, start: 0, end: 180, color: 'black', width: 3 }),
  ).toBe('draw_arc(1, 2, 3, 0, 180, "black", 3)');
  expect(eventAsCall({ t: 'rect', x: 1, y: 2, w: 3, h: 4, color: 'red', border: 'navy' })).toBe(
    'draw_rect(1, 2, 3, 4, "red", border="navy")',
  );
  expect(eventAsCall({ t: 'line', x1: 0, y1: 0, x2: 10, y2: 20, color: 'black', width: 3 })).toBe(
    'draw_line(0, 0, 10, 20, "black", 3)',
  );
  expect(
    eventAsCall({
      t: 'polygon',
      points: [
        [0, 0],
        [10, 0],
        [5, 8],
      ],
      color: 'purple',
    }),
  ).toBe('draw_polygon([(0, 0), (10, 0), (5, 8)], "purple")');
});
