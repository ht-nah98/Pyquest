import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { asCoach, expectNoPageScroll, newStudent, pythonReady, typeCode } from './helpers';

const SHOTS = process.env['PQ_SHOTS'] ?? 'test-results/shots';

type Guide = { id: string; steps: { code: string }[] };
const GUIDES = (
  JSON.parse(
    readFileSync(new URL('../../../content/studio/studio.json', import.meta.url), 'utf8'),
  ) as { guides: Guide[] }
).guides;
const stepCode = (id: string, i: number) => GUIDES.find((g) => g.id === id)?.steps[i]?.code ?? '';

async function runAndWait(page: Page) {
  await page.getByTestId('run').click();
  await expect(page.getByTestId('stage')).not.toHaveAttribute('data-frames', '0');
  await expect(page.getByTestId('run')).toBeVisible({ timeout: 30_000 });
}

test('🪜 Vẽ từng bước: look, draw a step, see it match, keep the step after a reload, end free', async ({
  page,
}) => {
  await newStudent(page);
  await page.getByTestId('to-studio').click();
  await page.waitForURL('**/studio');
  await page.getByTestId('guide-mode').click();
  await expect(page.getByTestId('guide-con-meo')).not.toContainText('Bản nháp');
  await expect(page.getByTestId('guide-con-meo')).toContainText('Vẽ sau thì nằm trên');
  await expect(page.locator('[data-testid="template-thumb"][data-drawn="true"]')).toHaveCount(
    GUIDES.length,
    { timeout: 30_000 },
  );
  await expectNoPageScroll(page);
  await page.screenshot({ path: `${SHOTS}/guide-pick-1280.png` });

  await page.getByTestId('guide-con-meo').click();
  await page.waitForURL(/\/studio\/[a-z0-9]+$/);
  await pythonReady(page);
  await expect(page.getByTestId('drawing-title')).toHaveValue('🐱 Con mèo');
  // The look step: every shape outlined and named, no 💡 Thử thách.
  await expect(page.getByTestId('guide-step')).toHaveText('Bước 1/6');
  // The look step opens on the picture itself; 🧩 shows it in named shapes.
  await expect(page.getByTestId('stage')).toHaveAttribute('data-parts', 'original');
  await expect(page.getByTestId('guide-view-original')).toHaveAttribute('aria-selected', 'true');
  await page.getByTestId('guide-view-guide').click();
  await expect(page.getByTestId('stage')).toHaveAttribute('data-parts', 'look');
  await expect(page.getByTestId('challenges')).toHaveCount(0);
  await expect(page.getByTestId('guide-prev')).toBeDisabled();
  await expectNoPageScroll(page);
  await page.screenshot({ path: `${SHOTS}/guide-look-1280.png` });
  // A step opens on the guide; 🖼️ shows the whole picture any time.
  await page.getByTestId('guide-next').click();
  await expect(page.getByTestId('stage')).toHaveAttribute('data-parts', 'step:0');
  await page.getByTestId('guide-view-original').click();
  await expect(page.getByTestId('stage')).toHaveAttribute('data-parts', 'original');
  await page.screenshot({ path: `${SHOTS}/guide-original-1280.png` });
  await page.getByTestId('guide-prev').click();

  // Step 1: the tail and the body are this step's (none done yet).
  await page.getByTestId('guide-next').click();
  await expect(page.getByTestId('guide-step')).toHaveText('Bước 2/6');
  await expect(page.getByTestId('stage')).toHaveAttribute('data-parts', 'step:0');
  await page.getByTestId('guide-show-hint').click();
  await expect(page.getByTestId('guide-hint')).toContainText('draw_ellipse(300, 450');
  // The start alone looks little like this step.
  await runAndWait(page);
  await expect(page.getByTestId('guide-likeness')).toBeVisible();
  await typeCode(page, stepCode('con-meo', 0));
  await runAndWait(page);
  await expect(page.getByTestId('guide-likeness')).toContainText('Giống bước này 100%');
  // The blocks follow the typed code.
  await expect(
    page
      .locator('.blocklyWorkspace > .blocklyBlockCanvas .blocklyText', { hasText: 'darkorange' })
      .first(),
  ).toBeVisible();
  await expect(page.getByTestId('guide-likeness')).toContainText('✓');

  // Step 2: the tail and the body are done (2 shapes), the ears and head outlined.
  await page.getByTestId('guide-next').click();
  await expect(page.getByTestId('stage')).toHaveAttribute('data-parts', 'step:2');
  // A score belongs to its step.
  await expect(page.getByTestId('guide-likeness')).toHaveCount(0);
  // 🧰 Cách dùng: each value of the hint's command, and where it lies on the shape.
  await page.getByTestId('guide-tool').click();
  await expect(page.getByTestId('guide-tool-help')).toContainText('draw_circle(x, y, bán_kính');
  await expect(page.getByTestId('guide-tool-help')).toContainText('100 → bán_kính');
  await expect(page.getByTestId('stage')).toHaveAttribute('data-mark', 'circle');
  await expectNoPageScroll(page);
  await page.screenshot({ path: `${SHOTS}/guide-tool-1280.png` });
  await expectNoPageScroll(page);
  await page.screenshot({ path: `${SHOTS}/guide-step-1280.png` });
  await page.setViewportSize({ width: 1866, height: 966 });
  await expectNoPageScroll(page);
  await page.screenshot({ path: `${SHOTS}/guide-step-1866.png` });
  await page.setViewportSize({ width: 1280, height: 720 });

  // Another step closes 🧰 and its marks.
  await page.getByTestId('guide-next').click();
  await expect(page.getByTestId('stage')).toHaveAttribute('data-mark', '');
  await page.getByTestId('guide-prev').click();

  // The drawing remembers its step.
  await page.waitForTimeout(500);
  await page.reload();
  await pythonReady(page);
  await expect(page.getByTestId('guide-step')).toHaveText('Bước 3/6');

  // The last step: no model, no score, the child's own way.
  for (let i = 0; i < 3; i++) await page.getByTestId('guide-next').click();
  await expect(page.getByTestId('guide-step')).toContainText('Bước 6/6');
  await expect(page.getByTestId('guide-card')).toContainText('Đổi theo ý em');
  await expect(page.getByTestId('stage')).toHaveAttribute('data-parts', 'off');
  await expect(page.getByTestId('guide-next')).toBeDisabled();
  await expect(page.getByTestId('ghost-toggle')).toHaveCount(0);

  // Back in the list, the drawing shows it follows a guide.
  await page.getByTestId('back').click();
  await page.waitForURL('**/studio');
  await expect(page.getByTestId('open-drawing').first()).toContainText('🪜 🐱 Con mèo');
});

test('🪜 a sky of stars: outlines without a pile of names', async ({ page }) => {
  await asCoach(page);
  await page.getByTestId('to-studio').click();
  await page.getByTestId('guide-mode').click();
  await page.getByTestId('guide-troi-sao').click();
  await page.waitForURL(/\/studio\/[a-z0-9]+$/);
  await pythonReady(page);
  // The look step opens on the picture itself; 🧩 shows it in named shapes.
  await expect(page.getByTestId('stage')).toHaveAttribute('data-parts', 'original');
  await expect(page.getByTestId('guide-view-original')).toHaveAttribute('aria-selected', 'true');
  await page.getByTestId('guide-view-guide').click();
  await expect(page.getByTestId('stage')).toHaveAttribute('data-parts', 'look');
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/guide-stars-look.png` });
});
