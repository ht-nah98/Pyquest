import { expect, test } from '@playwright/test';
import { expectNoPageScroll, newStudent, pythonReady } from './helpers';

const SHOTS = process.env['PQ_SHOTS'] ?? 'test-results/shots';

test('iPad: 🪜 pick a guide by finger; the step card and the stage fit the screen', async ({
  page,
}) => {
  await newStudent(page, 'Lan');
  await page.getByTestId('to-studio').tap();
  await page.getByTestId('guide-mode').tap();
  await expect(page.locator('[data-testid="template-thumb"][data-drawn="true"]')).toHaveCount(8, {
    timeout: 30_000,
  });
  await expectNoPageScroll(page);
  await page.screenshot({ path: `${SHOTS}/guide-pick-ipad.png` });
  await page.getByTestId('guide-nha-nho').tap();
  await page.waitForURL(/\/studio\/[a-z0-9]+$/);
  await pythonReady(page);
  await expect(page.getByTestId('stage')).toHaveAttribute('data-parts', 'look');
  await page.getByTestId('guide-next').tap();
  await expect(page.getByTestId('stage')).toHaveAttribute('data-parts', 'step:0');
  for (const id of ['guide-prev', 'guide-next', 'guide-show-hint', 'run']) {
    const box = await page.getByTestId(id).boundingBox();
    expect(box?.height ?? 0, id).toBeGreaterThanOrEqual(44);
  }
  await expectNoPageScroll(page);
  await page.screenshot({ path: `${SHOTS}/guide-step-ipad.png` });
});
