import { expect, test } from '@playwright/test';
import { asCoach, expectNoPageScroll, pythonReady } from './helpers';
import { sayWhere, where } from './mapsHelpers';

const SHOTS = process.env['PQ_SHOTS'] ?? 'test-results/shots';

test('iPad: a finger held on ➡️ walks the map, and lifting it off the button stops the walk', async ({
  page,
}) => {
  await asCoach(page);
  await page.getByTestId('to-maps').tap();
  await page.getByTestId('new-map').tap();
  await expect(page.getByTestId('template-thumb').first()).toHaveAttribute('data-drawn', 'true', {
    timeout: 60_000,
  });
  await page.getByTestId('template-khu-vuon').tap();
  await page.waitForURL(/\/maps\/[a-z0-9]+$/);
  await pythonReady(page);
  await sayWhere(page, 'khu-vuon');
  await page.getByTestId('run').tap();
  await expect(page.getByTestId('bubble').last()).toHaveText('285 300 0', { timeout: 60_000 });

  const pad = await page.getByTestId('pad-right').boundingBox();
  if (pad === null) throw new Error('no ➡️');
  expect(pad.height).toBeGreaterThanOrEqual(44); // finger-size
  const cdp = await page.context().newCDPSession(page);
  const on = { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [on] });
  await expect.poll(async () => (await where(page)).x, { timeout: 10_000 }).toBeGreaterThan(330);
  // The finger slides off the button before it lifts: the arrow is still let go.
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: on.x, y: on.y - 150 }],
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(200);
  const stopped = await where(page);
  await page.waitForTimeout(400);
  expect((await where(page)).x).toBe(stopped.x);
  await page.screenshot({ path: `${SHOTS}/maps-ipad.png` });
  await expectNoPageScroll(page);
});
