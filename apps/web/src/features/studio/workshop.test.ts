import type { Maps, Studio } from '@pyquest/content-schema';
import { describe, expect, test } from 'vitest';
import { MAP_SHELF, STUDIO_SHELF } from './drawings';
import { isGameCode, mapsWorkshop, studioWorkshop, thumbCode } from './workshop';

const stage = { width: 600, height: 600 };
const tpl = { id: 'a', title: 'A', level: 1 as const, code: 'x = 1', hint: 'h' };
const studio: Studio = {
  stage,
  starter: 'from pyquest import *\n',
  toolbox: ['pq_import'],
  challenges: [],
  templates: [tpl],
  guides: [],
  pictureGroups: [],
};
const maps: Maps = {
  open: false,
  stage,
  toolbox: ['pq_draw_map'],
  challenges: [],
  starters: [tpl],
  pictureGroups: [],
};

describe('workshops: the 🎨 studio and the 🗺️ maps share one list and one editor', () => {
  test('the studio traces its templates and starts free drawings from its starter', () => {
    const w = studioWorkshop(studio);
    expect(w).toMatchObject({ kind: 'studio', base: '/studio', shelf: STUDIO_SHELF, open: true });
    expect(w.traces).toEqual([tpl]);
    expect(w.starters).toEqual([]);
    expect(w.freeStarter).toBe(studio.starter);
  });

  test('maps copy a starter into a new map, have no free start and no tracing, 30 at most', () => {
    const w = mapsWorkshop(maps);
    expect(w).toMatchObject({ kind: 'maps', base: '/maps', shelf: MAP_SHELF, open: false });
    expect(w.shelf.max).toBe(30);
    expect(w.traces).toEqual([]);
    expect(w.starters).toEqual([tpl]);
    expect(w.freeStarter).toBeNull();
    expect(w.guide).toBeUndefined();
    expect(mapsWorkshop({ ...maps, guide: 'b00' }).guide).toBe('/l/b00');
    expect(studioWorkshop(studio).guide).toBeUndefined();
  });

  test('code with a def update() at the left edge runs as a game', () => {
    expect(isGameCode('x = 1\n\n\ndef update():\n    pass\n')).toBe(true);
    expect(isGameCode('def update_score():\n    pass\n')).toBe(false);
    expect(isGameCode('# def update():\n')).toBe(false);
  });

  test("a game's thumbnail draws its first frame: draw() is called once at the end", () => {
    expect(thumbCode('def draw():\n    pass\n')).toBe('def draw():\n    pass\n\ndraw()\n');
    expect(thumbCode('x = 1\n')).toBe('x = 1\n');
  });
});
