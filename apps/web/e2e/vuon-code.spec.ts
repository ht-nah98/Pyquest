import { expect, test } from '@playwright/test';
import { asCoach, expectNoPageScroll, newStudent, pythonReady, typeCode } from './helpers';

// Vườn Code, Bài 1 · Vòng lặp for: from 3 apples to 10 by changing one number.
const TEN = `from pyquest import *

for i in range(10):
    draw_circle(30 + i * 60, 300, 25, "red")
`;

test('the draft course is the coach’s only: a child does not see its card', async ({ page }) => {
  await newStudent(page);
  await expect(page.getByTestId('course-bay-qua-khe')).toBeVisible();
  await expect(page.getByTestId('course-vuon-code')).toHaveCount(0);
});

test('Bài 1: 3 apples become 10 with one number, and it looks like the model', async ({ page }) => {
  await asCoach(page);
  await expect(page.getByTestId('course-vuon-code')).toBeVisible();
  await page.goto('/l/v01/code?ex=v01-e1');
  await pythonReady(page);
  await page.getByTestId('run').click();
  await expect(page.getByTestId('goal-v01-e1-same')).toHaveAttribute('data-ok', 'false');
  await typeCode(page, TEN);
  await page.getByTestId('run').click();
  await expect(page.getByTestId('goal-v01-e1-same')).toHaveAttribute('data-ok', 'true');
  await expect(page.getByTestId('match-score')).toContainText('Giống mẫu 100%');
  await expectNoPageScroll(page);
  await page.screenshot({ path: 'test-results/shots/vuon-1280.png' });
  await page.setViewportSize({ width: 1866, height: 966 });
  await expectNoPageScroll(page);
  await page.screenshot({ path: 'test-results/shots/vuon-1866.png' });
});

test('the Đoán quiz shows the code on its own lines', async ({ page }) => {
  await asCoach(page);
  await page.goto('/l/v01');
  await expect(page.locator('[data-mode=present]')).toBeVisible();
  // Slide 2 of Bài 1 is the Đoán quiz.
  await page.keyboard.press('ArrowRight');
  const question = page.getByTestId('quiz').locator('p').first();
  await expect(question).toContainText('for i in range(3):');
  // Kept on their own lines: the question is several lines tall, not one long line.
  const box = await question.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThan(100);
  await page.screenshot({ path: 'test-results/shots/vuon-quiz-1280.png' });
});

// Bài 9 · Danh sách: a bar chart from a list of heights.
const BARS = `from pyquest import *

heights = [100, 200, 150, 250]
x = 60
for h in heights:
    draw_rect(x, 500 - h, 80, h, "teal")
    x = x + 120
`;

test('Bài 9: a list of heights draws a bar chart', async ({ page }) => {
  await asCoach(page);
  await page.goto('/l/v09/code?ex=v09-e2');
  await pythonReady(page);
  await typeCode(page, BARS);
  await page.getByTestId('run').click();
  await expect(page.getByTestId('goal-v09-e2-same')).toHaveAttribute('data-ok', 'true');
  await expectNoPageScroll(page);
  await page.screenshot({ path: 'test-results/shots/vuon-bars-1280.png' });
});

// Bài 11 · return: the area of a 6 × 4 grid is its number of squares.
const AREA = `from pyquest import *

def area(w, h):
    return w * h


for j in range(4):
    for i in range(6):
        draw_rect(60 + i * 60, 100 + j * 60, 50, 50, "gold")
a = area(6, 4)
print(a)
`;

test('Bài 11: area(6, 4) gives 24, the number of squares in the grid', async ({ page }) => {
  await asCoach(page);
  await page.goto('/l/v11/code?ex=v11-e2');
  await pythonReady(page);
  await typeCode(page, AREA);
  await page.getByTestId('run').click();
  await expect(page.getByTestId('goal-v11-e2-a')).toHaveAttribute('data-ok', 'true');
  await expect(page.getByTestId('goal-v11-e2-same')).toHaveAttribute('data-ok', 'true');
  await expect(page.getByTestId('var-watch')).toContainText('a = 24');
  await expectNoPageScroll(page);
  await page.screenshot({ path: 'test-results/shots/vuon-area-1280.png' });
});

test('🔮 Đoán số (Bài 7): a wrong guess fails and shows the real value; the right one passes', async ({
  page,
}) => {
  await asCoach(page);
  await page.goto('/l/v07/code?ex=v07-e3');
  await pythonReady(page);
  const code = `from pyquest import *

guess = GUESS
total = 0
for i in range(6):
    draw_circle(50 + i * 100, 300, 25, "red")
    total = total + 4
`;
  await typeCode(page, code.replace('GUESS', '20'));
  await page.getByTestId('run').click();
  await expect(page.getByTestId('goal-v07-e3-guess')).toHaveAttribute('data-ok', 'false');
  await expect(page.getByTestId('var-watch')).toContainText('total = 24');
  await typeCode(page, code.replace('GUESS', '24'));
  await page.getByTestId('run').click();
  await expect(page.getByTestId('goal-v07-e3-guess')).toHaveAttribute('data-ok', 'true');
  await page.screenshot({ path: 'test-results/shots/vuon-guess-1280.png' });
});

test('Bay Qua Khe after Vườn Code: review lessons are open and tagged; Bài 8 waits for Bài 0 only', async ({
  page,
}) => {
  await newStudent(page);
  await page.goto('/c/bay-qua-khe');
  await expect(page.getByTestId('lesson-l05')).toHaveAttribute('data-status', 'open');
  await expect(page.getByTestId('review-l05')).toContainText('Ôn');
  await expect(page.getByTestId('lesson-l08')).toHaveAttribute('data-status', 'locked');
  await expect(page.getByTestId('review-l08')).toHaveCount(0);
  await expectNoPageScroll(page);
  await page.screenshot({ path: 'test-results/shots/bay-review-1280.png' });
});
