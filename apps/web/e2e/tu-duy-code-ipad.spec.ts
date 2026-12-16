import { expect, test } from '@playwright/test';
import { asCoach, expectNoPageScroll, pythonReady, typeCode } from './helpers';

const SHOTS = process.env['PQ_SHOTS'] ?? 'test-results/shots';

test('Tư Duy Code on iPad: the problem screen and its replay fit without scrolling', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await asCoach(page);
  await page.goto('/l/t04/code?ex=t04-p4');
  await pythonReady(page);
  await typeCode(
    page,
    'def digit_sum(n):\n    s = 0\n    while n > 0:\n        s = s + n % 10\n        n = n // 10\n    return s\n',
  );
  await page.getByTestId('submit').click();
  await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'pass');
  await page.getByTestId('trace-play').tap();
  await expect(page.getByTestId('trace-ret')).toHaveText('13', { timeout: 20_000 });
  await expectNoPageScroll(page);
  await page.screenshot({ path: `${SHOTS}/tdc-ipad.png` });
});
