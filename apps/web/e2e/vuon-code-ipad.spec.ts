import { expect, test } from '@playwright/test';
import { asCoach, expectNoPageScroll, pythonReady } from './helpers';

test('iPad: Bài 4 lưới fits and runs', async ({ page }) => {
  await asCoach(page);
  await page.goto('/l/v04/code?ex=v04-e1');
  await pythonReady(page);
  await page.getByTestId('run').tap();
  await expect(page.getByTestId('match-score')).toBeVisible();
  await expectNoPageScroll(page);
  await page.screenshot({ path: 'test-results/shots/vuon-ipad.png' });
});

test('iPad: Bài 8 while fits and runs', async ({ page }) => {
  await asCoach(page);
  await page.goto('/l/v08/code?ex=v08-e1');
  await pythonReady(page);
  await page.getByTestId('run').tap();
  await expect(page.getByTestId('match-score')).toBeVisible();
  await expectNoPageScroll(page);
  await page.screenshot({ path: 'test-results/shots/vuon-while-ipad.png' });
});

test('iPad: Bài 10 functions with several parameters fit and run', async ({ page }) => {
  await asCoach(page);
  await page.goto('/l/v10/code?ex=v10-e1');
  await pythonReady(page);
  await page.getByTestId('run').tap();
  await expect(page.getByTestId('match-score')).toBeVisible();
  await expectNoPageScroll(page);
  await page.screenshot({ path: 'test-results/shots/vuon-fn-ipad.png' });
});
