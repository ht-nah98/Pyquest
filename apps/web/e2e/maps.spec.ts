import { expect, test } from '@playwright/test';
import { asCoach, codeText, expectNoPageScroll, newStudent, pythonReady } from './helpers';
import { newMap, sayWhere, where } from './mapsHelpers';

const SHOTS = process.env['PQ_SHOTS'] ?? 'test-results/shots';

test('maps: the coach makes a map, plays it with the arrows, renames and deletes it', async ({
  page,
}) => {
  await asCoach(page);
  await expect(page.getByTestId('to-maps')).toContainText('Bản đồ phiêu lưu');
  await newMap(page);
  await expect(page.getByTestId('drawing-title')).toHaveValue('🌳 Khu vườn nhỏ');
  expect(await codeText(page)).toContain('    "TTTTTTTTTTTTTTTTTTTT",\n');

  await sayWhere(page, 'khu-vuon');
  await page.getByTestId('run').click();
  await expect(page.getByTestId('stop')).toBeVisible();
  await expect(page.getByTestId('bubble').last()).toHaveText('285 300 0', { timeout: 60_000 });
  await expect(page.getByTestId('arrow-pad')).toBeVisible();
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await where(page)).x, { timeout: 10_000 }).toBeGreaterThan(330);
  await page.keyboard.up('ArrowRight');
  // A step may still be in flight with the key it took before the key went up.
  await page.waitForTimeout(200);
  const stopped = await where(page);
  await page.waitForTimeout(300);
  expect((await where(page)).x).toBe(stopped.x);
  expect((await where(page)).y).toBe(300);
  // The boy now faces right (frame 4 of hero-boy).
  expect((await where(page)).face).toBe(4);
  await page.screenshot({ path: `${SHOTS}/maps-play-1280.png` });
  await expectNoPageScroll(page);
  // ⬇️ while playing saves the frame on screen.
  const download = page.waitForEvent('download');
  await page.getByTestId('download').click();
  expect((await download).suggestedFilename()).toBe('khu-vuon-nho.png');
  await expect(page.getByTestId('stop')).toBeVisible();
  await page.setViewportSize({ width: 1866, height: 966 });
  await page.screenshot({ path: `${SHOTS}/maps-play-1866.png` });
  await page.setViewportSize({ width: 1280, height: 720 });

  await page.getByTestId('stop').click();
  await expect(page.getByTestId('arrow-pad')).toHaveCount(0);

  // Back on the list: the map is there, not on the 🎨 shelf.
  await page.goto('/maps');
  await expect(page.getByTestId('drawing-count')).toHaveText('1/30 bản đồ');
  await page.getByTestId('rename').click();
  await page.getByTestId('rename-input').fill('Vườn của em');
  await page.getByTestId('rename-save').click();
  await expect(page.getByTestId('open-drawing')).toHaveText('🗺️ Vườn của em');
  await page.getByTestId('new-map').click();
  await expect(page.getByTestId('template-thumb').nth(2)).toHaveAttribute('data-drawn', 'true', {
    timeout: 60_000,
  });
  await page.screenshot({ path: `${SHOTS}/maps-list-1280.png` });
  await page.goto('/studio');
  await expect(page.getByTestId('drawing-count')).toHaveText('0/50 tranh');
  await page.goto('/maps');
  page.once('dialog', (d) => void d.accept());
  await page.getByTestId('delete').click();
  await expect(page.getByTestId('no-drawings')).toBeVisible();
});

test('maps: ⭐⭐ the pond stops the walker at the shore; ⭐⭐⭐ the farm draws its house', async ({
  page,
}) => {
  await asCoach(page);
  await newMap(page, 'ao-ca');
  await sayWhere(page, 'ao-ca');
  await page.getByTestId('run').click();
  await expect(page.getByTestId('bubble').last()).toHaveText('180 270 0', { timeout: 60_000 });
  // Up from (285, 270): the pond above stops the girl before its water.
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(1500);
  await page.keyboard.up('ArrowUp');
  const at = await where(page);
  expect(at.y).toBeGreaterThan(200);
  expect(at.y).toBeLessThan(270);
  expect(at.face).toBe(6);
  await page.screenshot({ path: `${SHOTS}/maps-pond-1280.png` });
  await page.getByTestId('stop').click();

  await page.goto('/maps');
  await page.getByTestId('new-map').click();
  await page.getByTestId('template-nong-trai').click();
  await page.waitForURL(/\/maps\/[a-z0-9]+$/);
  await pythonReady(page);
  await page.getByTestId('run').click();
  await expect(page.getByTestId('stop')).toBeVisible();
  await expect(page.getByTestId('stage')).not.toHaveAttribute('data-frames', '0', {
    timeout: 60_000,
  });
  await expect(page.getByTestId('run-error')).toHaveCount(0);
  await page.screenshot({ path: `${SHOTS}/maps-farm-1280.png` });
});

test('maps: children do not see the card while maps.json is not open', async ({ page }) => {
  await newStudent(page);
  await expect(page.getByTestId('to-studio')).toBeVisible();
  await expect(page.getByTestId('to-maps')).toHaveCount(0);
  await page.goto('/maps');
  await expect(page.getByTestId('workshop-closed')).toBeVisible();
});
