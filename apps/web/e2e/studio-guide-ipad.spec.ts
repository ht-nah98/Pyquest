import { expect, test } from '@playwright/test';
import { asCoach, expectNoPageScroll, pythonReady } from './helpers';

const SHOTS = process.env['PQ_SHOTS'] ?? 'test-results/shots';

test('iPad: 🪜 pick a guide by finger; the step card and the stage fit the screen', async ({
  page,
}) => {
  await asCoach(page);
  await page.getByTestId('to-studio').tap();
  await page.getByTestId('guide-mode').tap();
  await expect(page.locator('[data-testid="template-thumb"][data-drawn="true"]')).toHaveCount(11, {
    timeout: 30_000,
  });
  await expectNoPageScroll(page);
  await page.screenshot({ path: `${SHOTS}/guide-pick-ipad.png` });
  await page.getByTestId('guide-nha-nho').tap();
  await page.waitForURL(/\/studio\/[a-z0-9]+$/);
  await pythonReady(page);
  // The look step opens on the picture itself; 🧩 shows it in named shapes.
  await expect(page.getByTestId('stage')).toHaveAttribute('data-parts', 'original');
  await expect(page.getByTestId('guide-view-original')).toHaveAttribute('aria-selected', 'true');
  await page.getByTestId('guide-view-guide').tap();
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
