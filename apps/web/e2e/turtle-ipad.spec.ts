import { expect, test } from '@playwright/test';
import { asCoach, expectNoPageScroll, pythonReady } from './helpers';

test('iPad: a turtle lesson fits; the 🐢 Rùa blocks are there', async ({ page }) => {
  await asCoach(page);
  await page.goto('/l/r04/code?ex=r04-e1');
  await pythonReady(page);
  await page.getByTestId('run').tap();
  await expect(page.getByTestId('match-score')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('🐢 Rùa').first()).toBeVisible();
  await expectNoPageScroll(page);
  await page.screenshot({ path: 'test-results/shots/turtle-ipad.png' });
});
