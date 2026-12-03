import { expect, test } from '@playwright/test';
import { asCoach, newStudent } from './helpers';

const SHOTS = process.env['PQ_SHOTS'] ?? 'test-results/shots';

test('🧪 Dạy thử: the coach marks a draft as approved, writes a note, reloads, and copies both', async ({
  page,
}) => {
  await asCoach(page);
  await page.getByTestId('to-review').click();
  await page.waitForURL('**/coach/review');
  await expect(page.getByTestId('review-group').first()).toBeVisible();
  // The draft courses, the closed 🗺️ card and the 🎨 templates are all there.
  await expect(page.getByText('🗺️ Bản đồ phiêu lưu')).toBeVisible();
  await expect(page.getByTestId('review-map:khu-vuon')).toBeVisible();
  await expect(page.getByTestId('review-template:ngoi-nha')).toBeVisible();

  const map = page.getByTestId('review-map:ao-ca');
  await map.getByTestId('review-ok').check();
  await map.getByTestId('review-note').fill('Cho thêm cá.');
  await page.reload();
  await expect(page.getByTestId('review-map:ao-ca').getByTestId('review-ok')).toBeChecked();
  await expect(page.getByTestId('review-map:ao-ca').getByTestId('review-note')).toHaveValue(
    'Cho thêm cá.',
  );
  await expect(page.getByTestId('review-count')).toContainText('1/');

  await page.getByTestId('review-copy').click();
  const text = page.getByTestId('review-text');
  await expect(text).toHaveValue(/✅ Đã duyệt:\n- 🗺️ Bản đồ phiêu lưu · 🏞️ Ao cá \(map:ao-ca\)/);
  await expect(text).toHaveValue(/Ao cá \(map:ao-ca\): Cho thêm cá\./);
  await page.screenshot({ path: `${SHOTS}/review-1280.png` });

  await page.getByTestId('review-map:khu-vuon').getByRole('link', { name: 'Mở' }).click();
  await page.waitForURL('**/maps');
});

test('🧪 Dạy thử is the coach’s: a child sees no card and is sent away', async ({ page }) => {
  await newStudent(page);
  await expect(page.getByTestId('to-studio')).toBeVisible();
  await expect(page.getByTestId('to-review')).toHaveCount(0);
  await page.goto('/coach/review');
  await expect(page).not.toHaveURL(/coach\/review/);
});
