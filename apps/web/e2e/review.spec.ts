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
  // Tư Duy Code is open; only its Cấp 2 drafts wait here. The 🗺️ maps are gone; 🎨 templates and 🪜 guides are there.
  await expect(page.getByTestId('review-lesson:t05')).toBeVisible();
  await expect(page.getByTestId('review-lesson:t01')).toHaveCount(0);
  await expect(page.getByText('🗺️ Bản đồ phiêu lưu')).toHaveCount(0);
  await expect(page.getByTestId('review-template:ngoi-nha')).toBeVisible();

  const lesson = page.getByTestId('review-guide:con-meo');
  await lesson.getByTestId('review-ok').check();
  await lesson.getByTestId('review-note').fill('Thêm một ví dụ.');
  await page.reload();
  await expect(page.getByTestId('review-guide:con-meo').getByTestId('review-ok')).toBeChecked();
  await expect(page.getByTestId('review-guide:con-meo').getByTestId('review-note')).toHaveValue(
    'Thêm một ví dụ.',
  );
  await expect(page.getByTestId('review-count')).toContainText('1/');

  await page.getByTestId('review-copy').click();
  const text = page.getByTestId('review-text');
  await expect(text).toHaveValue(/✅ Đã duyệt:\n- 🪜 Vẽ từng bước · 🐱 Con mèo \(guide:con-meo\)/);
  await expect(text).toHaveValue(/\(guide:con-meo\): Thêm một ví dụ\./);
  await page.screenshot({ path: `${SHOTS}/review-1280.png` });

  await page.getByTestId('review-template:ngoi-nha').getByRole('link', { name: 'Mở' }).click();
  await page.waitForURL('**/studio');
});

test('🧪 Dạy thử is the coach’s: a child sees no card and is sent away', async ({ page }) => {
  await newStudent(page);
  await expect(page.getByTestId('to-studio')).toBeVisible();
  await expect(page.getByTestId('to-review')).toHaveCount(0);
  await page.goto('/coach/review');
  await expect(page).not.toHaveURL(/coach\/review/);
});
