import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { VarWatch } from './RunPanel';

test('variables are shown the Python way: True/False, text in quotes', () => {
  render(
    <VarWatch
      result={{
        events: [],
        calls: [],
        vars: { over: true, ok: false, name: 'Lửa', x: 3 },
        stoppedByLimit: false,
      }}
    />,
  );
  const text = screen.getByTestId('var-watch').textContent;
  expect(text).toContain('over = True');
  expect(text).toContain('ok = False');
  expect(text).toContain('name = "Lửa"');
  expect(text).toContain('x = 3');
});

test('👣 while the turtle walks: the values at this step, and how many steps were shown', () => {
  render(
    <VarWatch
      result={{ events: [], calls: [], vars: { i: 3 }, stoppedByLimit: false }}
      step={{ vars: { i: 1, size: 80 }, count: 2 }}
    />,
  );
  const box = screen.getByTestId('var-watch');
  expect(box.textContent).toContain('👣 Bước này:');
  expect(box.textContent).toContain('i = 1');
  expect(box.textContent).toContain('size = 80');
  expect(box.textContent).not.toContain('i = 3');
  expect(box.getAttribute('data-steps')).toBe('2');
});
