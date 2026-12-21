import { expect, test } from '@playwright/test';
import { asCoach, expectNoPageScroll, newStudent, pythonReady, typeCode } from './helpers';

const SHOTS = process.env['PQ_SHOTS'] ?? 'test-results/shots';

const MERGE =
  'def merge(a, b):\n    out = []\n    i = 0\n    j = 0\n    while i < len(a) and j < len(b):\n' +
  '        if a[i] <= b[j]:\n            out.append(a[i])\n            i = i + 1\n        else:\n' +
  '            out.append(b[j])\n            j = j + 1\n    while i < len(a):\n        out.append(a[i])\n' +
  '        i = i + 1\n    while j < len(b):\n        out.append(b[j])\n        j = j + 1\n    return out\n';

test('Cấp 2 · dãy ô: lists are numbered cells, the cell i points at is lit, a new cell flashes', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await asCoach(page);
  await page.goto('/l/t07/code?ex=t07-p10');
  await expect(page.getByTestId('problem-screen')).toBeVisible();
  await pythonReady(page);
  await typeCode(page, MERGE);
  await page.getByTestId('run').click();
  await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'examples-ok');

  // merge([1, 4, 6], [2, 3, 7]): a and b are rows of cells with their numbers; out starts empty.
  await expect(page.getByTestId('cells-a')).toBeVisible();
  await expect(page.getByTestId('cell-a-2')).toHaveText('6');
  // Step until out has its first cell: i and j are on the first cells, out[0] has just appeared.
  for (let k = 0; k < 6; k += 1) await page.getByTestId('trace-next').click();
  await expect(page.getByTestId('cell-out-0')).toHaveText('1');
  await expect(page.getByTestId('cell-a-0')).toHaveAttribute('data-lit', 'true');
  await expect(page.getByTestId('cell-a-0-names')).toHaveText('↑i');
  await expect(page.getByTestId('cell-b-0-names')).toHaveText('↑j');
  await expect(page.getByTestId('cell-a-1')).toHaveAttribute('data-lit', 'false');
  await page.getByTestId('trace-next').click();
  await expect(page.getByTestId('cell-a-1')).toHaveAttribute('data-lit', 'true');
  await expectNoPageScroll(page);
  await page.screenshot({ path: `${SHOTS}/tdc-cells-1280.png` });
  await page.setViewportSize({ width: 1866, height: 966 });
  await expectNoPageScroll(page);
  await page.screenshot({ path: `${SHOTS}/tdc-cells-1866.png` });
  await page.setViewportSize({ width: 1080, height: 730 });
  await expectNoPageScroll(page);
  await page.screenshot({ path: `${SHOTS}/tdc-cells-ipad.png` });

  // A word is cells too, on the 🎞️ slide of the Chuỗi lesson (written down, no Python).
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/l/t08?mode=self');
  await page.getByTestId('slide-menu-toggle').click();
  await page.getByTestId('slide-menu').getByText('Đoán bước tiếp theo').click();
  await expect(page.getByTestId('trace-quiz')).toBeVisible();
  await page.getByTestId('trace-end').click();
  await expect(page.getByTestId('cell-s-1')).toHaveText('u');
  await expect(page.getByTestId('cell-s-1-names')).toHaveText('↑ch');
  await expect(page.getByTestId('box-r-value')).toHaveCount(0);
  await expect(page.getByTestId('cell-r-0')).toHaveText('m');
  await page.screenshot({ path: `${SHOTS}/tdc-cells-slide.png` });
});

test('Cấp 2 is open: a child opens a list problem and sees the cells', async ({ page }) => {
  await newStudent(page);
  await page.goto('/l/t05/code?ex=t05-p1');
  await expect(page.getByTestId('problem-screen')).toBeVisible();
  await expect(page.getByTestId('statement')).toContainText('total([3, 1, 4])');
});
