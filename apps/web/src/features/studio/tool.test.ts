import { describe, expect, test } from 'vitest';
import { catalog } from '../../content/catalog';
import { parseCall } from './tool';

const known = (n: string) => n.startsWith('draw_') || n === 'random_int';

describe('🧰 the call in a hint', () => {
  test('values as written, text with commas kept whole', () => {
    expect(parseCall('draw_circle(300, 260, 100, "orange")', known)).toEqual({
      name: 'draw_circle',
      args: ['300', '260', '100', '"orange"'],
    });
    expect(parseCall('draw_text("a, b", 10, 20)', known)?.args).toEqual(['"a, b"', '10', '20']);
  });

  test('sums and brackets inside a value stay one value', () => {
    expect(parseCall('draw_rect(20 + i * 75, 300, 40, 180, "burlywood")', known)?.args).toEqual([
      '20 + i * 75',
      '300',
      '40',
      '180',
      '"burlywood"',
    ]);
    expect(parseCall('draw_line(max(1, 2), 0, 5, 5)', known)?.args).toEqual([
      'max(1, 2)',
      '0',
      '5',
      '5',
    ]);
  });

  test('the first known command wins; unknown calls and plain lines give nothing', () => {
    expect(parseCall('x = random_int(0, 600)', known)).toEqual({
      name: 'random_int',
      args: ['0', '600'],
    });
    expect(parseCall('den_long(250, "orange")', known)).toBeNull();
    expect(parseCall('def den_long(x, mau):', known)).toBeNull();
    expect(parseCall('draw_circle(1, 2', known)).toBeNull();
  });
});

describe('🧰 every 🪜 hint is explained', () => {
  test('a hint that calls a pyquest command names it, and that command explains every value given', () => {
    const entries = catalog.library();
    const library = (n: string) => entries.some((e) => e.name === n);
    const guides = catalog.studio()?.guides ?? [];
    expect(guides.length).toBeGreaterThan(0);
    const missing: string[] = [];
    let explained = 0;
    for (const g of guides)
      for (const s of g.steps) {
        const call = parseCall(s.hint, library);
        if (call === null) continue;
        const params = entries.find((e) => e.name === call.name)?.params ?? [];
        if (call.args.length > params.length) missing.push(`${g.id}: ${s.hint}`);
        else explained++;
      }
    expect(missing).toEqual([]);
    expect(explained).toBeGreaterThan(40);
  });
});
