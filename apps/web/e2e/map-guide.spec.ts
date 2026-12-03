import { expect, test } from '@playwright/test';
import { asCoach, expectNoPageScroll, pythonReady, typeCode } from './helpers';

const SHOTS = process.env['PQ_SHOTS'] ?? 'test-results/shots';

test('📖 from the maps card: block pictures on the slides, then an exercise graded cell for cell', async ({
  page,
}) => {
  await asCoach(page);
  await page.getByTestId('to-maps').click();
  await page.getByTestId('maps-guide').click();
  await page.waitForURL('**/l/b00');
  // Slide 1 is the numbered grid; slide 2 the first block next to the map it draws.
  await expect(page.getByTestId('slide-b00-grid').locator('img')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/map-guide-grid-1280.png` });
  await page.getByTestId('slide-next').click();
  const fill = page.getByTestId('slide-b00-fill').locator('img');
  await expect(fill).toBeVisible();
  await expect
    .poll(() => fill.evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await page.screenshot({ path: `${SHOTS}/map-guide-slide-1280.png` });

  await page.goto('/l/b00/code?ex=b00-e4');
  await pythonReady(page);
  await page.getByTestId('run').click();
  await expect(page.getByTestId('goal-b00-e4-map')).toHaveAttribute('data-ok', 'false');
  // A tree one cell off is not the model's map.
  await typeCode(
    page,
    'from pyquest import *\n\nfill_map("C")\nput_tile("X", 3, 3)\nput_tile("H", 10, 10)\ndraw_map()\n',
  );
  await page.getByTestId('run').click();
  await expect(page.getByTestId('goal-b00-e4-run')).toHaveAttribute('data-ok', 'true');
  await expect(page.getByTestId('goal-b00-e4-map')).toHaveAttribute('data-ok', 'false');
  await typeCode(
    page,
    'from pyquest import *\n\nfill_map("C")\nput_tile("X", 2, 3)\nput_tile("H", 10, 10)\ndraw_map()\n',
  );
  await page.getByTestId('run').click();
  await expect(page.getByTestId('goal-b00-e4-map')).toHaveAttribute('data-ok', 'true');
  await expect(page.getByTestId('ghost-toggle')).toBeVisible();
  await expectNoPageScroll(page);
  await page.screenshot({ path: `${SHOTS}/map-guide-code-1280.png` });
});
