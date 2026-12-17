import { describe, expect, test } from 'vitest';
import { DexieStore } from '../../storage/dexieStore';
import { emptyLessonState } from '../../storage/store';
import { currentLesson } from '../coach/summary';
import { lessonStatus } from '../course/progress';
import {
  cleanTitle,
  createDrawing,
  deleteDrawing,
  drawingsOf,
  MAP_SHELF,
  MAX_DRAWINGS,
  nextTitle,
  pngName,
  renameDrawing,
  rowOf,
} from './drawings';

let n = 0;
const fresh = () => new DexieStore(`pq-studio-test-${String(++n)}`);
const STARTER = 'from pyquest import *\n';

describe('drawings in the progress store', () => {
  test('a new drawing is a studio: row with the starter code and the next free name', async () => {
    const store = fresh();
    const p = await store.createProfile('Minh', '🦊', 'student');
    const id = await createDrawing(store, p.id, STARTER, 1000);
    expect(id).not.toBeNull();
    const row = rowOf(id ?? '');
    expect(row.length).toBeLessThanOrEqual(40);
    const state = await store.getLessonState(p.id, row);
    expect(state?.files['main.py']).toBe(STARTER);
    expect(state?.studio).toEqual({ title: 'Tranh 1', createdAt: 1000, changedAt: 1000 });
    await createDrawing(store, p.id, STARTER, 2000);
    const list = drawingsOf(await store.allLessonStates(p.id));
    expect(list.map((d) => d.title)).toEqual(['Tranh 2', 'Tranh 1']);
  });

  test('a 📐 drawing remembers its template and is named after it; old drawings have none', async () => {
    const store = fresh();
    const p = await store.createProfile('Minh', '🦊', 'student');
    const tpl = { id: 'ngoi-nha', title: '🏠 Ngôi nhà' };
    const a = (await createDrawing(store, p.id, STARTER, 1000, tpl)) ?? '';
    const b = (await createDrawing(store, p.id, STARTER, 2000, tpl)) ?? '';
    await createDrawing(store, p.id, STARTER, 3000);
    const state = await store.getLessonState(p.id, rowOf(a));
    expect(state?.studio).toEqual({
      title: '🏠 Ngôi nhà',
      createdAt: 1000,
      changedAt: 1000,
      template: 'ngoi-nha',
    });
    const list = drawingsOf(await store.allLessonStates(p.id));
    expect(list.map((d) => [d.title, d.template])).toEqual([
      ['Tranh 3', undefined],
      ['🏠 Ngôi nhà 2', 'ngoi-nha'],
      ['🏠 Ngôi nhà', 'ngoi-nha'],
    ]);
    expect(list.find((d) => d.id === b)?.template).toBe('ngoi-nha');
  });

  test('a 🪜 drawing remembers its guide, starts at the look step, and begins with the guide start', async () => {
    const store = fresh();
    const p = await store.createProfile('Minh', '🦊', 'student');
    const start = 'from pyquest import *\n\nclear("white")\n';
    const g = { id: 'con-meo', title: '🐱 Con mèo', guide: true };
    const id = (await createDrawing(store, p.id, start, 1000, g)) ?? '';
    const state = await store.getLessonState(p.id, rowOf(id));
    expect(state?.files['main.py']).toBe(start);
    expect(state?.studio).toEqual({
      title: '🐱 Con mèo',
      createdAt: 1000,
      changedAt: 1000,
      guide: 'con-meo',
      step: 0,
    });
    const list = drawingsOf(await store.allLessonStates(p.id));
    expect(list[0]).toMatchObject({ guide: 'con-meo' });
    expect(list[0]).not.toHaveProperty('template');
  });

  test('rename and delete; a deleted drawing leaves a tombstone without code', async () => {
    const store = fresh();
    const p = await store.createProfile('Minh', '🦊', 'student');
    const id = (await createDrawing(store, p.id, STARTER, 1000)) ?? '';
    await renameDrawing(store, p.id, id, '  Ngôi   nhà  ', 3000);
    let list = drawingsOf(await store.allLessonStates(p.id));
    expect(list).toEqual([{ id, title: 'Ngôi nhà', createdAt: 1000, changedAt: 3000 }]);
    await renameDrawing(store, p.id, id, '   ', 4000);
    list = drawingsOf(await store.allLessonStates(p.id));
    expect(list[0]?.title).toBe('Ngôi nhà');
    await deleteDrawing(store, p.id, id, 5000);
    expect(drawingsOf(await store.allLessonStates(p.id))).toEqual([]);
    const gone = await store.getLessonState(p.id, rowOf(id));
    expect(gone?.studio?.deleted).toBe(true);
    expect(gone?.files).toEqual({});
  });

  test(`at most ${String(MAX_DRAWINGS)} drawings; deleting one makes room`, async () => {
    const store = fresh();
    const p = await store.createProfile('Minh', '🦊', 'student');
    let last = '';
    for (let i = 0; i < MAX_DRAWINGS; i++)
      last = (await createDrawing(store, p.id, STARTER, i)) ?? '';
    expect(await createDrawing(store, p.id, STARTER, 99)).toBeNull();
    await deleteDrawing(store, p.id, last);
    expect(await createDrawing(store, p.id, STARTER, 100)).not.toBeNull();
  });

  test('studio rows do not change course progress or the coach summary', () => {
    const lessons = [
      {
        id: 'l00',
        courseId: 'c',
        order: 0,
        title: 'A',
        hidden: true,
        unlocksRoadmap: [],
        exercises: [],
      },
    ];
    const states = new Map([
      [rowOf('x'), { ...emptyLessonState(), done: true, studio: { title: 'T', createdAt: 1 } }],
    ]);
    expect(lessonStatus(lessons, rowOf('x'), states, 'student')).toBe('hidden');
    expect(currentLesson(lessons, states)?.id).toBe('l00');
  });
});

describe('🗺️ maps are a shelf of their own (spec 2026-12-03 §5.3)', () => {
  test('maps live in map: rows, up to 30, named after their starter; drawings and maps never mix', async () => {
    const store = fresh();
    const p = await store.createProfile('Minh', '🦊', 'student');
    const drawing = await createDrawing(store, p.id, STARTER, 1000);
    const map = await createDrawing(
      store,
      p.id,
      'def update():\n    pass\n',
      2000,
      { id: 'khu-vuon', title: '🌳 Khu vườn nhỏ' },
      MAP_SHELF,
    );
    expect(rowOf(map ?? '', MAP_SHELF)).toBe(`map:${map ?? ''}`);
    const states = await store.allLessonStates(p.id);
    expect(drawingsOf(states).map((d) => d.id)).toEqual([drawing]);
    expect(drawingsOf(states, MAP_SHELF).map((d) => [d.id, d.title])).toEqual([
      [map, '🌳 Khu vườn nhỏ'],
    ]);
    expect(MAP_SHELF.max).toBe(30);
    await renameDrawing(store, p.id, map ?? '', 'Ao của em', 3000, MAP_SHELF);
    expect(drawingsOf(await store.allLessonStates(p.id), MAP_SHELF)[0]?.title).toBe('Ao của em');
    await deleteDrawing(store, p.id, map ?? '', 4000, MAP_SHELF);
    expect(drawingsOf(await store.allLessonStates(p.id), MAP_SHELF)).toEqual([]);
    expect(drawingsOf(await store.allLessonStates(p.id))).toHaveLength(1);
  });

  test(`at most ${String(MAP_SHELF.max)} maps, whatever the number of drawings`, async () => {
    const store = fresh();
    const p = await store.createProfile('Minh', '🦊', 'student');
    for (let i = 0; i < MAP_SHELF.max; i++)
      expect(await createDrawing(store, p.id, STARTER, i, undefined, MAP_SHELF)).not.toBeNull();
    expect(await createDrawing(store, p.id, STARTER, 99, undefined, MAP_SHELF)).toBeNull();
    expect(await createDrawing(store, p.id, STARTER, 100)).not.toBeNull();
    expect(nextTitle([], MAP_SHELF.name)).toBe('Bản đồ 1');
  }, 30_000);
});

describe('names', () => {
  test('cleanTitle trims, shortens and never returns empty', () => {
    expect(cleanTitle('  a   b ')).toBe('a b');
    expect(cleanTitle('x'.repeat(60))).toHaveLength(40);
    expect(cleanTitle('', 'Tranh 3')).toBe('Tranh 3');
  });

  test('nextTitle skips names in use', () => {
    const d = (title: string) => ({ id: title, title, createdAt: 0, changedAt: 0 });
    expect(nextTitle([])).toBe('Tranh 1');
    expect(nextTitle([d('Tranh 2')])).toBe('Tranh 3');
    expect(nextTitle([d('Mây')])).toBe('Tranh 2');
  });

  test('pngName is ASCII, from the title', () => {
    expect(pngName('Ngôi nhà đẹp!')).toBe('ngoi-nha-dep.png');
    expect(pngName('Đèn lồng Hội An')).toBe('den-long-hoi-an.png');
    expect(pngName('🎨🎨')).toBe('tranh.png');
  });
});
