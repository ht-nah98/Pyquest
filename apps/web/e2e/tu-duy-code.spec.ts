import { expect, test, type Page } from '@playwright/test';
import { asCoach, expectNoPageScroll, pythonReady, typeCode } from './helpers';

const SHOTS = process.env['PQ_SHOTS'] ?? 'test-results/shots';

const WRONG =
  'def sum_to(n):\n    s = 0\n    for i in range(1, n + 1):\n        s = s + 1\n    return s\n';
const RIGHT =
  'def sum_to(n):\n    s = 0\n    for i in range(1, n + 1):\n        s = s + i\n    return s\n';

type SavedRow = {
  lessonId: string;
  state: { exercises?: Record<string, { files: Record<string, string> } | undefined> };
};

/** The code saved on this device for one problem (IndexedDB): what a reload will show. */
async function savedCode(page: Page, lessonId: string, problemId: string): Promise<string> {
  const rows = await page.evaluate(async (): Promise<SavedRow[]> => {
    const all: SavedRow[] = [];
    for (const d of await indexedDB.databases()) {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const r = indexedDB.open(d.name ?? '');
        r.onsuccess = () => {
          resolve(r.result);
        };
        r.onerror = () => {
          reject(new Error('no db'));
        };
      });
      if (!db.objectStoreNames.contains('lessons')) continue;
      all.push(
        ...(await new Promise<SavedRow[]>((resolve) => {
          const r = db.transaction('lessons').objectStore('lessons').getAll();
          r.onsuccess = () => {
            resolve(r.result as SavedRow[]);
          };
        })),
      );
    }
    return all;
  });
  const row = rows.find((r) => r.lessonId === lessonId);
  return row?.state.exercises?.[problemId]?.files['main.py'] ?? '';
}

async function openProblem(page: Page, lesson: string, problem: string) {
  await page.goto(`/l/${lesson}/code?ex=${problem}`);
  await expect(page.getByTestId('problem-screen')).toBeVisible();
  await pythonReady(page);
}

test.describe('Tư Duy Code (ADR 0019)', () => {
  test.beforeEach(async ({ page }) => {
    await asCoach(page);
  });

  test('a problem: try the examples, watch the code run, submit, and the problem is done', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openProblem(page, 't03', 't03-p1');
    await expect(page.getByTestId('statement')).toContainText('sum_to(4) → 10');
    await expect(page.getByTestId('trace-empty')).toBeVisible();
    await expectNoPageScroll(page);

    // A wrong function: the example says what it wanted and what came back.
    await typeCode(page, WRONG);
    await page.getByTestId('run').click();
    await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'fail');
    await expect(page.getByTestId('verdict')).toContainText('cần 10, hàm của em trả về 4');
    await expect(page.getByTestId('test-dot-0')).toHaveAttribute('data-state', 'fail');
    await expect(page.getByTestId('test-dot-2')).toHaveAttribute('data-state', 'unknown');

    // The replay: boxes for n and s; stepping moves through the lines and the editor lights the line.
    await expect(page.getByTestId('trace-view')).toBeVisible();
    await expect(page.getByTestId('box-n-value')).toHaveText('4');
    await expect(page.getByTestId('trace-line')).toContainText('Sắp chạy dòng 2');
    await page.getByTestId('trace-next').click();
    await page.getByTestId('trace-next').click();
    await expect(page.getByTestId('box-s-value')).toHaveText('0');
    await page.getByTestId('trace-end').click();
    await expect(page.getByTestId('trace-ret')).toHaveText('4');
    await expect(page.getByTestId('trace-line')).toContainText('cần 10');
    await expect(page.locator('.pq-line-select')).toHaveCount(1);
    await page.screenshot({ path: `${SHOTS}/tdc-fail-1280.png` });

    // Editing marks the replay as old.
    await typeCode(page, RIGHT);
    await expect(page.getByTestId('trace-stale')).toBeVisible();
    await page.getByTestId('run').click();
    await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'examples-ok');
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'pass');
    await expect(page.getByTestId('test-dot-4')).toHaveAttribute('data-state', 'ok');
    await expect(page.getByTestId('exercise-t03-p1')).toHaveAttribute('data-done', 'true');
    await page.getByTestId('trace-end').click();
    await expect(page.getByTestId('trace-ret')).toHaveText('10');
    await expectNoPageScroll(page);
    await page.screenshot({ path: `${SHOTS}/tdc-pass-1280.png` });
    await page.setViewportSize({ width: 1866, height: 966 });
    await expectNoPageScroll(page);
    await page.screenshot({ path: `${SHOTS}/tdc-pass-1866.png` });

    // Back to the lesson (leaving saves at once), then open the problem again: the code and the ✓ are kept.
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByTestId('back').click();
    await page.waitForURL('**/l/t03');
    await expect.poll(() => savedCode(page, 't03', 't03-p1')).toContain('s = s + i');
    await openProblem(page, 't03', 't03-p1');
    await expect(page.locator('.cm-content')).toContainText('s = s + i');
    await expect(page.getByTestId('exercise-t03-p1')).toHaveAttribute('data-done', 'true');
  });

  test('a hidden test that fails is shown, and the replay can run it', async ({ page }) => {
    test.setTimeout(120_000);
    await openProblem(page, 't03', 't03-p1');
    // Right for the examples (4 and 1), wrong from 10 on: only a hidden test catches it.
    await typeCode(
      page,
      'def sum_to(n):\n    if n >= 10:\n        return 0\n    return n * (n + 1) // 2\n',
    );
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'fail');
    await expect(page.getByTestId('verdict')).toContainText('Một bộ ẩn');
    await expect(page.getByTestId('verdict')).toContainText('sum_to(10)');
    await page.getByTestId('replay-failed').click();
    await expect(page.getByTestId('trace-call')).toContainText('sum_to(10) → cần 55');
    await expect(page.getByTestId('trace-pick')).toHaveValue('[10]');
  });

  test('an endless loop is stopped, a forbidden str is refused, a misspelt function is named', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openProblem(page, 't03', 't03-p1');
    await typeCode(
      page,
      'def sum_to(n):\n    s = 0\n    while n > 0:\n        s = s + n\n    return s\n',
    );
    await page.getByTestId('run').click();
    await expect(page.getByTestId('verdict')).toContainText('chạy mãi không dừng', {
      timeout: 30_000,
    });
    await typeCode(page, 'def sum_too(n):\n    return 0\n');
    await page.getByTestId('run').click();
    await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'missing');

    await openProblem(page, 't04', 't04-p4');
    await typeCode(
      page,
      'def digit_sum(n):\n    s = 0\n    for c in str(n):\n        s = s + int(c)\n    return s\n',
    );
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'forbidden');
    await expect(page.getByTestId('verdict')).toContainText('% 10 và // 10');
    await expect(page.getByTestId('exercise-t04-p4')).toHaveAttribute('data-done', 'false');
  });

  test('slides: the 🎞️ replay stops before the quiz, goes on after the right answer; 🧪 tries the own function', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.goto('/l/t03?mode=self');
    await page.getByTestId('slide-menu-toggle').click();
    await page.getByTestId('slide-menu').getByText('Đoán bước tiếp theo').click();
    await expect(page.getByTestId('trace-quiz')).toBeVisible();
    await page.getByTestId('trace-end').click();
    await expect(page.getByTestId('trace-count')).toHaveText('5/5');
    await expect(page.getByTestId('box-s-value')).toHaveText('1');
    await page.screenshot({ path: `${SHOTS}/tdc-slide-quiz.png` });
    await page
      .getByTestId('quiz')
      .getByRole('button', { name: /^.\s*3$/ })
      .click();
    await expect(page.getByTestId('quiz-explain')).toContainText('Đúng rồi');
    await expect(page.getByTestId('trace-count')).toHaveText('5/12');
    await page.getByTestId('trace-next').click();
    await expect(page.getByTestId('box-s-value')).toHaveText('3');

    // 🧪 Playtest: the child's own sum_to (the starter here: returns 0) against the right answer.
    await page.getByTestId('slide-menu-toggle').click();
    await page.getByTestId('slide-menu').getByText('Tự đặt số').click();
    await expect(page.getByTestId('try-run')).toHaveText(/Chạy hàm/, { timeout: 60_000 });
    await page.getByTestId('try-arg-n').fill('5');
    await page.getByTestId('try-guess').fill('15');
    await page.getByTestId('try-run').click();
    await expect(page.getByTestId('try-result')).toContainText('em đoán 15 ✓');
    await expect(page.getByTestId('try-result')).toContainText('hàm của em trả về 0 ✗');
    await expect(page.getByTestId('try-result')).toContainText('đáp án đúng 15');
    await expect(page.getByTestId('try-count')).toHaveText('Đã thử 1/3');
    await page.getByTestId('try-arg-n').fill('mèo');
    await page.getByTestId('try-run').click();
    await expect(page.getByTestId('try-msg')).toContainText('Ô n');
    await expectNoPageScroll(page);
    await page.screenshot({ path: `${SHOTS}/tdc-slide-try.png` });
  });
});
