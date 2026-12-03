import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';
import { pythonReady, typeCode } from './helpers';

const MAPS = JSON.parse(
  readFileSync(new URL('../../../content/maps/maps.json', import.meta.url), 'utf8'),
) as { starters: { id: string; code: string }[] };

/**
 * The starter's code with print(x, y, huong) in draw(): the bubble then says where the walker is in every frame
 * (AGENTS.md §9.8). Read from maps.json: the editor only renders the lines on screen.
 */
export async function sayWhere(page: Page, starter: string): Promise<void> {
  const code = MAPS.starters.find((s) => s.id === starter)?.code ?? '';
  expect(code).toContain('def draw():\n');
  await typeCode(page, code.replace('def draw():\n', 'def draw():\n    print(x, y, huong)\n'));
}

/** The walker's place, read from the last bubble. */
export async function where(page: Page): Promise<{ x: number; y: number; face: number }> {
  const text = (await page.getByTestId('bubble').last().textContent()) ?? '';
  const m = /^(-?\d+) (-?\d+) (\d+)$/.exec(text.trim());
  if (m === null) throw new Error(`not a place: ${text}`);
  return { x: Number(m[1]), y: Number(m[2]), face: Number(m[3]) };
}

/** 🗺️ card → ➕ Bản đồ mới → the ⭐ starter: a new map named after it, its code already a game. */
export async function newMap(page: Page, starter = 'khu-vuon'): Promise<void> {
  await page.getByTestId('to-maps').click();
  await page.waitForURL('**/maps');
  await page.getByTestId('new-map').click();
  await expect(page.getByTestId('template-thumb').first()).toHaveAttribute('data-drawn', 'true', {
    timeout: 60_000,
  });
  await page.getByTestId(`template-${starter}`).click();
  await page.waitForURL(/\/maps\/[a-z0-9]+$/);
  await pythonReady(page);
}
