/**
 * First-visit load times of the production build under a weak laptop and slow networks (CPU and network throttled
 * through Chrome). Needs a local production build served WITHOUT Supabase, coach PIN 2468:
 *   cd apps/web
 *   VITE_SUPABASE_URL= VITE_SUPABASE_PUBLISHABLE_KEY= VITE_COACH_PIN=2468 npx vite build --outDir /tmp/pq-prod --emptyOutDir
 *   npx vite preview --outDir /tmp/pq-prod --port 5301 --strictPort &
 *   node perf/load.mjs            (PQ_BASE=http://localhost:5301 by default)
 * Numbers on 03/12/2026, before the performance pass (home · lesson slides · code screen with Python ready · MB):
 *   fast                 313 ms · 161 ms · 1.6 s  · 11.7 MB
 *   weak laptop (CPU x4) + 4G      2.4 s · 1.1 s · 29.9 s · 11.8 MB
 *   weak (CPU x6) + slow 3G        5.1 s · 1.4 s · 72.4 s · 11.8 MB
 */
const BASE = process.env.PQ_BASE ?? 'http://localhost:5301';
import { chromium } from 'playwright';
const browser = await chromium.launch();
for (const [label, cpu, net] of [
  ['fast', 1, null],
  ['weak laptop + 4G', 4, { down: 4e6 / 8, up: 1e6 / 8, lat: 80 }],
  ['weak + slow 3G', 6, { down: 1.6e6 / 8, up: 0.75e6 / 8, lat: 150 }],
]) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  if (net) {
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      downloadThroughput: net.down,
      uploadThroughput: net.up,
      latency: net.lat,
    });
  }
  let bytes = 0;
  page.on('response', async (r) => {
    try {
      bytes += (await r.body()).length;
    } catch {}
  });
  const t0 = Date.now();
  await page.goto(`${BASE}/`);
  await page.getByTestId('nickname').waitFor({ timeout: 180000 });
  const tHome = Date.now() - t0;
  await page.getByTestId('coach-pin').fill('2468');
  await page.getByTestId('coach-enter').click();
  await page.waitForURL('**/courses');
  const t1 = Date.now();
  await page.goto(`${BASE}/l/l01`);
  await page.locator('[data-testid^="slide-"]').first().waitFor({ timeout: 180000 });
  const tSlides = Date.now() - t1;
  const t2 = Date.now();
  await page.goto(`${BASE}/l/l01/code`);
  await page.getByTestId('run').filter({ hasText: 'Chạy' }).waitFor({ timeout: 300000 });
  const tCode = Date.now() - t2;
  console.log(
    `${label}: home ${tHome} ms · lesson slides ${tSlides} ms · code screen ready (Python) ${tCode} ms · ${(bytes / 1048576).toFixed(1)} MB downloaded`,
  );
  await ctx.close();
}
await browser.close();
