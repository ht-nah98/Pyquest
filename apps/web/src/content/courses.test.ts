import type { LibraryEntry } from '@pyquest/content-schema';
import { librarySource } from '@pyquest/runtime';
import { beforeAll, describe, expect, test } from 'vitest';
import { opensLesson, seesCourse } from './access';
import { catalog } from './catalog';
import { headOf } from './lessonHead';
import {
  inCourseOrder,
  libraryFor,
  readBody,
  readCourses,
  studioLibrary,
  type CourseLinks,
} from './courses';

const course = (id: string, lessonIds: string[], after?: string): CourseLinks => ({
  id,
  lessons: lessonIds.map((l, order) => ({ id: l, order })),
  ...(after === undefined ? {} : { after }),
});
const entry = (name: string, lesson?: string): LibraryEntry => ({
  name,
  signature: name,
  vi: name,
  why: name,
  example: name,
  ...(lesson === undefined ? {} : { lesson }),
});

describe('inCourseOrder', () => {
  const order = (...cs: CourseLinks[]) => inCourseOrder(cs).map((c) => c.id);

  test('a course sits below the one it comes after, whatever the folder names', () => {
    const a = course('a', [], 'b');
    const b = course('b', []);
    const c = course('c', [], 'a');
    expect(order(a, b, c)).toEqual(['b', 'a', 'c']);
    expect(order(c, a, b)).toEqual(['b', 'a', 'c']);
  });

  test('unknown and circular links lose no course', () => {
    expect(order(course('a', [], 'nope'), course('b', []))).toEqual(['a', 'b']);
    expect(order(course('a', [], 'b'), course('b', [], 'a'))).toEqual(['a', 'b']);
  });
});

describe('libraryFor', () => {
  const entries = [
    entry('print', 'l00'),
    entry('clear', 'l01'),
    entry('str', 'l02'),
    entry('dict', 'h01'),
    entry('turtle', 'v00'),
    entry('later'),
  ];
  const courses = [
    course('first', ['l00', 'l01', 'l02']),
    course('game', ['h00', 'h01'], 'first'),
    course('other', ['v00']),
    course('third', ['m00'], 'game'),
  ];
  const names = (id: string) => libraryFor(entries, courses, id).map((e) => e.name);

  test('the own course up to this lesson; order numbers do not leak between courses', () => {
    expect(names('l00')).toEqual(['print']);
    expect(names('l01')).toEqual(['print', 'clear']);
    expect(names('l02')).toEqual(['print', 'clear', 'str']);
    expect(names('v00')).toEqual(['turtle']);
  });

  test('a course after another one knows all of it, and all that came before that', () => {
    expect(names('h00')).toEqual(['print', 'clear', 'str']);
    expect(names('h01')).toEqual(['print', 'clear', 'str', 'dict']);
    expect(names('m00')).toEqual(['print', 'clear', 'str', 'dict']);
  });

  test('what only a draft course teaches reaches no child: not in a course after it, nor in the studio', () => {
    const draft = courses.map((c) => (c.id === 'game' ? { ...c, draft: true } : c));
    const inLesson = (id: string) => libraryFor(entries, draft, id).map((e) => e.name);
    expect(inLesson('m00')).toEqual(['print', 'clear', 'str']);
    expect(inLesson('h01')).toEqual(['print', 'clear', 'str', 'dict']); // the coach, in the draft itself
    const studio = (cs: readonly CourseLinks[]) =>
      studioLibrary([...entries, { ...entry('mouse_x'), gameOnly: true }], cs).map((e) => e.name);
    expect(studio(courses)).toEqual(['print', 'clear', 'str', 'dict', 'turtle', 'later']);
    expect(studio(draft)).toEqual(['print', 'clear', 'str', 'turtle', 'later']);
    // Its course is not there at all (a broken draft is skipped).
    expect(studio(draft.filter((c) => c.id !== 'game'))).toEqual(studio(draft));
  });

  test('an unknown lesson lists nothing', () => {
    expect(names('x99')).toEqual([]);
  });
});

describe('readCourses', () => {
  const file = (dir: string, more: object = {}) => ({
    [`/content/courses/${dir}/course.json`]: {
      id: dir,
      title: dir,
      summary: dir,
      lessonIds: [`${dir}00`],
      roadmap: [],
      ...more,
    },
  });
  const lesson = (dir: string, more: object = {}) => ({
    [`/content/courses/${dir}/lessons/${dir}00.json`]: {
      id: `${dir}00`,
      courseId: dir,
      order: 0,
      title: 'Bài',
      hidden: true,
      ...more,
    },
  });
  const ok = [file('a'), lesson('a')] as const;
  const read = (courses: object, lessons: object) => [
    ...readCourses(
      courses as Record<string, unknown>,
      Object.fromEntries(Object.entries(lessons).map(([path, json]) => [path, headOf(json)])),
    ).values(),
  ];

  test('a whole course is read', () => {
    expect(read(...ok).map((c) => [c.id, c.lessons.length])).toEqual([['a', 1]]);
  });

  test('a broken draft course, or one with a broken lesson, is left out; the others are there', () => {
    const badCourse = file('b', { draft: true, title: '' });
    expect(read({ ...ok[0], ...badCourse }, { ...ok[1], ...lesson('b') })).toEqual(read(...ok));
    const draft = file('b', { draft: true });
    const badLesson = lesson('b', { title: 5 });
    expect(read({ ...ok[0], ...draft }, { ...ok[1], ...badLesson })).toEqual(read(...ok));
  });

  test('a broken draft lesson of an open course is left out alone', () => {
    const bad = {
      '/content/courses/a/lessons/a01.json': { id: 'a01', title: 5, draft: true },
    };
    expect(read(ok[0], { ...ok[1], ...bad })).toEqual(read(...ok));
  });

  test('broken content that is no draft still fails loudly', () => {
    expect(() => read(file('a', { title: '' }), ok[1])).toThrow();
    expect(() => read(ok[0], lesson('a', { title: 5 }))).toThrow();
    expect(() => read(file('a', { title: '', draft: false }), ok[1])).toThrow();
  });
});

test('a hidden lesson shows nothing of what is already written in it', () => {
  const half = {
    id: 'a00',
    courseId: 'a',
    order: 0,
    title: 'Bài',
    hidden: true,
    summary: '',
    unlocksRoadmap: ['bird'],
    exercises: [{ id: 'a00-e1', title: '' }],
  };
  expect(headOf(half)).toEqual({
    id: 'a00',
    courseId: 'a',
    order: 0,
    title: 'Bài',
    hidden: true,
    unlocksRoadmap: [],
    exercises: [],
  });
});

test('a head keeps broken values for readCourses to judge', () => {
  expect(headOf(null)).toBeNull();
  expect(headOf('text')).toBe('text');
  expect(headOf({ id: 'a00', title: 5, exercises: [null] })).toMatchObject({
    title: 5,
    exercises: [{ id: undefined }],
  });
});

describe('readBody', () => {
  const ok = { id: 'a00', courseId: 'a', order: 0, title: 'Bài', hidden: true };
  const broken = { id: 'a01', title: 5 };

  test('a hidden lesson does not open; the sample game comes along', () => {
    expect(readBody(false, [ok], 'x = 1')).toEqual({ lessons: new Map(), sampleGame: 'x = 1' });
  });

  test('broken drafts are left out, anything else broken fails loudly', () => {
    expect(readBody(true, [ok, broken], undefined).lessons.size).toBe(0);
    expect(readBody(false, [{ ...broken, draft: true }], undefined).lessons.size).toBe(0);
    expect(() => readBody(false, [broken], undefined)).toThrow();
  });
});

describe('📘 Thư viện tells the truth', () => {
  test('every command shows all its parameters, or … where some are left out', () => {
    for (const e of catalog.library()) {
      const code = librarySource(e.name)?.split('\n')[0] ?? '';
      const real = /^def \w+\((.*)\):$/.exec(code)?.[1];
      const shown = /\((.*)\)$/.exec(e.signature)?.[1];
      if (real === undefined || shown === undefined || shown.includes('…')) continue;
      const count = (list: string) => (list === '' ? 0 : list.split(',').length);
      expect([e.name, count(shown)]).toEqual([e.name, count(real)]);
    }
  });

  test('key_pressed takes a key and Space is only its default; draw_image can be made bigger', () => {
    const of = (name: string) => catalog.library().find((e) => e.name === name);
    expect(of('key_pressed')?.signature).toContain('"space"');
    expect(of('draw_image')?.vi).toContain('scale');
    expect(of('draw_image')?.vi).toContain('mirror');
  });
});

describe('the real courses', () => {
  beforeAll(async () => {
    await Promise.all(catalog.courses().map((c) => catalog.load(c.id)));
  });

  test('the head of every lesson says the same as the lesson', () => {
    for (const c of catalog.courses()) {
      expect(c.lessons.length).toBeGreaterThan(0);
      for (const head of c.lessons) {
        const l = catalog.openLesson(head.id);
        if (head.hidden === true) {
          expect(l).toBeUndefined();
          continue;
        }
        // A broken draft is left out of the body on purpose; content:check reports it.
        if (l === undefined && (head.draft === true || c.draft === true)) continue;
        // Tư Duy Code lessons list their problems as the head's exercises (ADR 0019).
        const list = l?.exercises ?? l?.problems ?? [];
        expect(l && { ...l, exercises: list }).toMatchObject(head);
        expect(head.exercises.length).toBe(list.length);
        expect(Object.keys(head)).not.toContain('steps');
      }
    }
  });

  test('the studio lists exactly the commands a child may know', () => {
    expect(catalog.library('studio').map((e) => e.name)).toEqual(
      catalog
        .library()
        .filter(
          (e) =>
            e.gameOnly !== true &&
            (e.lesson === undefined || catalog.courseOf(e.lesson)?.id === 'bay-qua-khe'),
        )
        .map((e) => e.name),
    );
  });

  test('Vườn Code (lớp 4, a draft) comes first, then Bay Qua Khe, then Hầm Ngọc (a draft, 600 × 600) and Tư Duy Code (a draft), then the 🗺️ guide', () => {
    expect(catalog.courses().map((c) => c.id)).toEqual([
      'vuon-code',
      'bay-qua-khe',
      'ham-ngoc',
      'tu-duy-code',
      'ban-do',
    ]);
    expect(catalog.course('tu-duy-code')).toMatchObject({ draft: true, after: 'bay-qua-khe' });
    expect(catalog.course('ban-do')).toMatchObject({ draft: true, after: 'ham-ngoc' });
    expect(catalog.course('vuon-code')).toMatchObject({ draft: true });
    expect(catalog.course('bay-qua-khe')).toMatchObject({ after: 'vuon-code' });
    expect(catalog.course('ham-ngoc')).toMatchObject({ draft: true, after: 'bay-qua-khe' });
    expect(catalog.lessonStage('h00')).toEqual({ width: 600, height: 600 });
    expect(catalog.lessonStage('l00')).toEqual({ width: 400, height: 600 });
    expect(catalog.sampleGame('ham-ngoc')).toContain('def update');
  });

  test('Bay Qua Khe after Vườn Code (ADR 0016): lessons 1–7, 10, 12 are review; 0, 8, 9, 11, 13+ are not', () => {
    const own = catalog.course('bay-qua-khe')?.lessons ?? [];
    expect(own.filter((l) => l.review === true).map((l) => l.id)).toEqual([
      'l01',
      'l02',
      'l03',
      'l04',
      'l05',
      'l06',
      'l07',
      'l10',
      'l12',
    ]);
  });

  test('every Bay Qua Khe lesson lists what it listed before: its own course up to its order', () => {
    const own = catalog.course('bay-qua-khe')?.lessons ?? [];
    expect(own).toHaveLength(26);
    for (const l of own) {
      const before = catalog.library().filter((e) => {
        const at = own.find((x) => x.id === e.lesson);
        return at !== undefined && at.order <= l.order;
      });
      expect(catalog.library(l.id)).toEqual(before);
    }
  });

  test('Bài 0 of Hầm Ngọc knows every command Bay Qua Khe taught', () => {
    const names = catalog.library('h00').map((e) => e.name);
    expect(names).toEqual(
      expect.arrayContaining(['draw_image', 'key_pressed', 'random_int', 'play_music']),
    );
    expect(catalog.library('h00')).toEqual(catalog.library('l25'));
    expect(names).not.toContain('draw_circle');
  });

  test('a child never sees the draft course, nor opens a lesson of it; the coach does', () => {
    const draft = catalog.course('ham-ngoc');
    const open = catalog.course('bay-qua-khe');
    if (draft === undefined || open === undefined) throw new Error('courses');
    expect(seesCourse(draft, 'student')).toBe(false);
    expect(seesCourse(draft, 'coach')).toBe(true);
    expect(seesCourse(open, 'student')).toBe(true);
    expect(opensLesson(draft, 'h00', 'student')).toBe(false);
    expect(opensLesson(draft, 'h00', 'coach')).toBe(true);
    expect(opensLesson(open, 'l00', 'student')).toBe(true);
    // The course approved, one lesson still a draft: that lesson stays closed.
    expect(opensLesson({ ...draft, draft: false }, 'h00', 'student')).toBe(false);
  });
});
