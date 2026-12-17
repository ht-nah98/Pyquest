import { expect, test } from '@playwright/test';
import { FakeSupabase } from './fakeSupabase';

test('Tư Duy Code: the coach reads a child’s problem code and runs every test', async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const fake = new FakeSupabase();
  fake.addCoach('hlv@example.com', 'mat-khau-hlv');
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await fake.attach(context);
  const page = await context.newPage();
  await page.goto('/');
  await page.getByTestId('coach-open').click();
  await page.getByTestId('coach-email').fill('hlv@example.com');
  await page.getByTestId('coach-password').fill('mat-khau-hlv');
  await page.getByTestId('coach-go').click();
  await page.getByTestId('to-coach').click();
  await page.getByTestId('new-login').fill('an');
  await page.getByTestId('new-nickname').fill('An');
  await page.getByTestId('new-password').fill('an2015');
  await page.getByTestId('new-go').click();
  await expect(page.getByTestId('new-result')).toBeVisible();

  // The child's saved work: right for small n, wrong from 10 on.
  const id = fake.profiles.find((p) => p.login === 'an')?.id ?? '';
  fake.lessons.set(`${id}/t03`, {
    user_id: id,
    lesson_id: 't03',
    updated_at: new Date().toISOString(),
    state: {
      stepIndex: 1,
      slideIndex: 4,
      quizAnswers: {},
      files: {},
      done: false,
      doneSteps: [],
      exercises: {
        't03-p1': {
          files: {
            'main.py':
              'def sum_to(n):\n    if n >= 10:\n        return 0\n    return n * (n + 1) // 2\n',
          },
        },
      },
    },
  });

  await page.goto(`/coach/s/${id}/l/t03?ex=t03-p1`);
  await expect(page.getByTestId('student-code')).toContainText('if n >= 10');
  await page.getByTestId('coach-run').click();
  await expect(page.getByTestId('coach-tests')).toContainText('✓ sum_to(4) → cần 10');
  await expect(page.getByTestId('coach-tests')).toContainText('✗ sum_to(10) → cần 55, bé: 0');
  await expect(page.getByTestId('trace-view')).toBeVisible({ timeout: 60_000 });
  await context.close();
});
