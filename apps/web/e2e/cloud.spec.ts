import { readFileSync } from 'node:fs';
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { FakeSupabase } from './fakeSupabase';
import { codeText, pythonReady, typeCode } from './helpers';

const SOLUTION =
  (
    JSON.parse(
      readFileSync(
        new URL('../../../content/courses/bay-qua-khe/lessons/l01.json', import.meta.url),
        'utf8',
      ),
    ) as { exercises: { id: string; solution: Record<string, string> }[] }
  ).exercises[0]?.solution['main.py'] ?? '';

const SHOTS = process.env['PQ_SHOTS'] ?? 'test-results/shots';

// Every device a test opens, closed after it: a left-over page keeps Pyodide running and starves the next test.
const opened: BrowserContext[] = [];
test.afterEach(async () => {
  await Promise.all(opened.splice(0).map((c) => c.close()));
});

async function device(browser: Browser, fake: FakeSupabase): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  opened.push(context);
  await fake.attach(context);
  return context.newPage();
}

async function studentLogin(page: Page, login: string, password: string) {
  await page.goto('/');
  await page.getByTestId('login-name').fill(login);
  await page.getByTestId('login-password').fill(password);
  await page.getByTestId('login-go').click();
}

test('accounts: the coach adds a child; the child learns on two devices, offline too; the coach sees the code', async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const fake = new FakeSupabase();
  fake.addCoach('hlv@example.com', 'mat-khau-hlv');

  // The coach signs in and adds a child.
  const coach = await device(browser, fake);
  await coach.goto('/');
  await coach.getByTestId('coach-open').click();
  await coach.getByTestId('coach-email').fill('hlv@example.com');
  await coach.getByTestId('coach-password').fill('mat-khau-hlv');
  await coach.getByTestId('coach-go').click();
  await coach.getByTestId('to-coach').click();
  await coach.getByTestId('new-login').fill('an');
  await coach.getByTestId('new-nickname').fill('An Nhiên');
  // The password field starts empty: the coach types one the child can remember.
  await expect(coach.getByTestId('new-password')).toHaveValue('');
  await coach.getByTestId('new-password').fill('an2015');
  await coach.getByTestId('new-go').click();
  await expect(coach.getByTestId('new-result')).toContainText('mật khẩu an2015');
  await expect(
    coach.getByTestId('progress-grid-bay-qua-khe').getByTestId('student-an'),
  ).toContainText('An Nhiên');
  await coach.screenshot({ path: `${SHOTS}/cloud-coach-home.png` });

  // A wrong password says so in words.
  const a = await device(browser, fake);
  await studentLogin(a, 'an', 'an2016');
  await expect(a.getByTestId('login-error')).toContainText('chưa đúng');
  await a.screenshot({ path: `${SHOTS}/cloud-login.png` });

  // Device A: the child finishes exercise 1; it reaches the cloud. Capitals from an iPad keyboard still work.
  await studentLogin(a, 'an', 'AN2015');
  await a.waitForURL('**/courses');
  await a.goto('/l/l01/code');
  await pythonReady(a);
  await typeCode(a, SOLUTION);
  await a.getByTestId('run').click();
  await expect(a.getByTestId('exercise-l01-e1')).toHaveAttribute('data-done', 'true');
  await expect(a.getByTestId('sync-status')).toHaveAttribute('data-sync', 'synced', {
    timeout: 15_000,
  });
  await expect
    .poll(
      () =>
        (fake.lesson('an', 'l01')?.state as { exercisesDone?: string[] } | undefined)
          ?.exercisesDone,
    )
    .toContain('l01-e1');

  // Device B: same child, a new browser; the ✓ is there.
  const b = await device(browser, fake);
  await studentLogin(b, 'an', 'an2015');
  await b.waitForURL('**/courses');
  await b.goto('/l/l01/code');
  await pythonReady(b);
  await expect(b.getByTestId('exercise-l01-e1')).toHaveAttribute('data-done', 'true');

  // Device A loses Wi-Fi: the work stays on the device and goes up when the network is back.
  await a.context().setOffline(true);
  await a.getByTestId('exercise-l01-e2').click();
  await pythonReady(a);
  await typeCode(a, 'from pyquest import *\n# viết khi mất mạng\n');
  await expect(a.getByTestId('sync-status')).toHaveAttribute('data-sync', /offline|pending/, {
    timeout: 15_000,
  });
  await a.context().setOffline(false);
  await expect(a.getByTestId('sync-status')).toHaveAttribute('data-sync', 'synced', {
    timeout: 20_000,
  });
  await expect
    .poll(() => JSON.stringify(fake.lesson('an', 'l01')?.state ?? {}))
    .toContain('viết khi mất mạng');

  // The coach sees the child's code, read-only, and can run it.
  const id = fake.profiles.find((p) => p.login === 'an')?.id ?? '';
  await coach.goto(`/coach/s/${id}`);
  await expect(coach.getByTestId('see-l01-e1')).toContainText('✓');
  await coach.getByTestId('see-l01-e1').click();
  await expect(coach.getByTestId('student-code')).toContainText('draw_rect');
  await coach.getByTestId('coach-run').click();
  await expect(coach.locator('canvas').first()).not.toHaveAttribute('data-frames', '0', {
    timeout: 60_000,
  });
  await coach.screenshot({ path: `${SHOTS}/cloud-coach-code.png` });

  // Signing out asks first, then shows the sign-in screen again.
  b.on('dialog', (d) => void d.accept());
  await b.getByTestId('profile-button').click();
  await expect(b.getByTestId('login-name')).toBeVisible();
  expect(await codeText(a)).toContain('viết khi mất mạng');
});

test('passwords: the coach reads a child’s password, changes it; an old PIN account still signs in', async ({
  browser,
}) => {
  const fake = new FakeSupabase();
  fake.addCoach('hlv@example.com', 'mat-khau-hlv');
  fake.addStudent('binh', 'Bình', '482913'); // made before passwords were kept: no readable copy

  const coach = await device(browser, fake);
  await coach.goto('/');
  await coach.getByTestId('coach-open').click();
  await coach.getByTestId('coach-email').fill('hlv@example.com');
  await coach.getByTestId('coach-password').fill('mat-khau-hlv');
  await coach.getByTestId('coach-go').click();
  await coach.getByTestId('to-coach').click();
  await coach.getByTestId('new-login').fill('an');
  await coach.getByTestId('new-nickname').fill('An Nhiên');
  await coach.getByTestId('new-password').fill('an2015');
  await coach.getByTestId('new-go').click();
  await expect(coach.getByTestId('new-result')).toContainText('mật khẩu an2015');

  // The old account still signs in with its PIN; its page asks for a new password.
  const old = await device(browser, fake);
  await studentLogin(old, 'binh', '482913');
  await old.waitForURL('**/courses');
  const binh = fake.profiles.find((p) => p.login === 'binh')?.id ?? '';
  await coach.goto(`/coach/s/${binh}`);
  await expect(coach.getByTestId('student-password')).toContainText('Chưa lưu');

  // Hidden until the coach asks: the page may be on the projector.
  const an = fake.profiles.find((p) => p.login === 'an')?.id ?? '';
  await coach.goto(`/coach/s/${an}`);
  await expect(coach.getByTestId('student-password')).not.toContainText('an2015');
  await coach.getByTestId('show-password').click();
  await expect(coach.getByTestId('student-password')).toContainText('an2015');

  // A new password: the field starts empty, too short is refused, saving says so.
  await expect(coach.getByTestId('new-password')).toHaveValue('');
  await coach.getByTestId('new-password').fill('an20');
  await expect(coach.getByTestId('set-password')).toBeDisabled();
  await coach.getByTestId('new-password').fill('an2016');
  await coach.getByTestId('set-password').click();
  await expect(coach.getByTestId('student-msg')).toContainText('Đã lưu');
  await expect(coach.getByTestId('student-msg')).not.toContainText('an2016'); // 🙈 must hide it everywhere
  await expect(coach.getByTestId('student-password')).toContainText('an2016');
  await coach.screenshot({ path: `${SHOTS}/cloud-coach-password.png`, fullPage: true });
  await coach.setViewportSize({ width: 1080, height: 730 });
  await coach.screenshot({ path: `${SHOTS}/cloud-coach-password-ipad.png`, fullPage: true });

  const a = await device(browser, fake);
  await studentLogin(a, 'an', 'an2015');
  await expect(a.getByTestId('login-error')).toContainText('chưa đúng');
  await a.setViewportSize({ width: 1080, height: 730 });
  await a.screenshot({ path: `${SHOTS}/cloud-login-ipad.png` });
  await studentLogin(a, 'an', 'an2016');
  await a.waitForURL('**/courses');
});
