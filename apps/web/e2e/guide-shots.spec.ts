import { expect, test } from '@playwright/test';
import { asCoach, typeCode } from './helpers';
import { newMap } from './mapsHelpers';

/**
 * Not a test: pictures of block stacks for the 📖 map guide slides (spec 2026-12-03 §10). Runs only with
 * PQ_GUIDE_SHOTS=<dir>; tools/guide/compose.py puts each next to the map it draws.
 */
const OUT = process.env['PQ_GUIDE_SHOTS'];
const IMPORT = 'from pyquest import *\n\n';
export const GUIDE: Record<string, string> = {
  fill: 'fill_map("C")\ndraw_map()\n',
  row: 'fill_map("C")\nfill_row("D", 10, 0, 19)\ndraw_map()\n',
  column: 'fill_map("C")\nfill_row("D", 10, 0, 19)\nfill_column("D", 9, 0, 19)\ndraw_map()\n',
  put: 'fill_map("C")\nput_tile("X", 4, 4)\nput_tile("H", 14, 15)\ndraw_map()\n',
  pond: 'fill_map("C")\nfor i in range(3, 7):\n    fill_row("N", i, 12, 16)\ndraw_map()\n',
};

/** A word only that stack shows, so the picture waits for it. */
const KEY: Record<string, string> = {
  fill: 'tô cả bản đồ',
  row: 'đường',
  column: 'tô cột',
  put: 'sồi',
  pond: 'nước',
};

test.skip(OUT === undefined, 'only when making the guide pictures');
test.use({ viewport: { width: 1866, height: 966 } });

test('guide pictures: block stacks', async ({ page }) => {
  await asCoach(page);
  await newMap(page);
  for (const [name, code] of Object.entries(GUIDE)) {
    await typeCode(page, IMPORT + code);
    const pane = page.getByTestId('blocks-pane');
    // The stack of the code just typed: the starter's pines are gone, the new last block is there.
    await expect(pane.locator('.blocklyText', { hasText: 'thông' })).toHaveCount(0);
    await expect(pane.locator('.blocklyText', { hasText: 'vẽ bản đồ' }).first()).toBeVisible();
    await expect(pane.locator('.blocklyText', { hasText: KEY[name] ?? '' }).first()).toBeVisible();
    await page.waitForTimeout(400);
    const clip = await pane.evaluate((el) => {
      const blocks = [...el.querySelectorAll('.blocklyBlockCanvas > .blocklyDraggable')];
      const rects = blocks.map((b) => b.getBoundingClientRect());
      const pad = 6;
      const x = Math.min(...rects.map((r) => r.left)) - pad;
      const y = Math.min(...rects.map((r) => r.top)) - pad;
      return {
        x,
        y,
        width: Math.max(...rects.map((r) => r.right)) + pad - x,
        height: Math.max(...rects.map((r) => r.bottom)) + pad - y,
      };
    });
    await page.screenshot({ path: `${OUT ?? ''}/${name}.png`, clip });
  }
});
