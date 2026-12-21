import { expect, test } from '@playwright/test';
import { newStudent } from './helpers';

/** A whole lesson file (a head is asked for with ?head). ADR 0012. */
const isBody = (url: string) => /\/lessons\/[a-z]\d{2}\.json/.test(url) && !/[?&]head\b/.test(url);

test('a child gets both open courses: Bay Qua Khe and Tư Duy Code', async ({ page }) => {
  const bodies: string[] = [];
  page.on('request', (r) => {
    if (isBody(r.url())) bodies.push(/([a-z]\d{2})\.json/.exec(r.url())?.[1] ?? '');
  });
  await newStudent(page);
  await page.getByTestId('course-bay-qua-khe').click();
  await expect(page.getByTestId('lesson-l25')).toBeVisible();
  // A course comes whole (ADR 0012): its draft lessons too (Cấp 2), which still do not open for a child.
  await expect.poll(() => new Set(bodies).size).toBe(34);
  await page.goto('/courses');
  await expect(page.getByTestId('course-tu-duy-code')).toBeVisible();
  await page.screenshot({
    path: `test-results/shots/courses-child-${test.info().project.name}.png`,
  });
  await page.getByTestId('course-tu-duy-code').click();
  await expect(page.getByTestId('lesson-t01')).toBeVisible();
  await page.getByTestId('lesson-t01').click();
  await expect(page).toHaveURL(/\/l\/t01/);
});

test('the network is down: the page says so, and ↻ opens the lesson once it is back', async ({
  page,
}) => {
  await newStudent(page);
  let down = true;
  await page.route(
    (u) => isBody(u.href),
    (route) => (down ? route.abort() : route.continue()),
  );
  await page.goto('/l/l00');
  await expect(page.getByTestId('course-failed')).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/course-failed.png' });
  down = false;
  await page.getByRole('button', { name: /Thử lại/ }).click();
  await expect(page.getByTestId('slide-l00-hello')).toBeVisible();
});
