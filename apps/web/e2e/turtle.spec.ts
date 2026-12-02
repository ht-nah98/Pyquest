import { expect, test } from '@playwright/test';
import { asCoach, expectNoPageScroll, newStudent, pythonReady, typeCode } from './helpers';

// Rùa Họa Sĩ, Bài 5 · Xoắn ốc vuông (ADR 0015): the turtle walks step by step and 👣 shows i.
const SPIRAL = `from pyquest import *

for i in range(12):
    forward(i * 15)
    left(90)
`;

test('the draft course is the coach’s only: a child does not see its card', async ({ page }) => {
  await newStudent(page);
  await expect(page.getByTestId('course-bay-qua-khe')).toBeVisible();
  await expect(page.getByTestId('course-rua-hoa-si')).toHaveCount(0);
});

test('the turtle draws the spiral; 👣 showed the values step by step; it looks like the model', async ({
  page,
}) => {
  await asCoach(page);
  await expect(page.getByTestId('course-rua-hoa-si')).toBeVisible();
  await page.goto('/l/r05/code?ex=r05-e2');
  await pythonReady(page);
  await typeCode(page, SPIRAL);
  await page.getByTestId('run').click();
  await expect(page.getByTestId('goal-r05-e2-same')).toHaveAttribute('data-ok', 'true', {
    timeout: 20_000,
  });
  // A counter, not a passing value (AGENTS.md §9.8): every turtle step was shown with its values.
  await expect(page.getByTestId('var-watch')).toHaveAttribute('data-steps', '24');
  await expect(page.getByTestId('var-watch')).toContainText('i = 11');
  await expect(page.getByTestId('match-score')).toContainText('Giống mẫu 100%');
  await expectNoPageScroll(page);
  await page.screenshot({ path: 'test-results/shots/turtle-1280.png' });
  await page.setViewportSize({ width: 1866, height: 966 });
  await expectNoPageScroll(page);
  await page.screenshot({ path: 'test-results/shots/turtle-1866.png' });
});

test('mid-walk, 👣 Bước này shows the values of the step on screen', async ({ page }) => {
  await asCoach(page);
  await page.goto('/l/r05/code?ex=r05-e2');
  await pythonReady(page);
  await typeCode(page, SPIRAL);
  await page.getByTestId('run').click();
  await expect(page.getByTestId('var-watch')).toContainText('👣 Bước này:');
  await page.screenshot({ path: 'test-results/shots/turtle-step-1280.png' });
});
