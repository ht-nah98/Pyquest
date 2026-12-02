import type { LessonHead } from '@pyquest/content-schema';
import { describe, expect, test } from 'vitest';
import { emptyLessonState, type LessonState } from '../../storage/store';
import { litRoadmap, lessonStatus } from './progress';

const open = (id: string, order: number, unlocks: string[] = []): LessonHead => ({
  id,
  courseId: 'c',
  order,
  title: id,
  unlocksRoadmap: unlocks,
  exercises: [],
});
const hidden = (id: string, order: number): LessonHead => ({
  id,
  courseId: 'c',
  order,
  title: id,
  hidden: true,
  unlocksRoadmap: [],
  exercises: [],
});
const done = (): LessonState => ({ ...emptyLessonState(), done: true });

const lessons = [
  open('l00', 0),
  open('l01', 1, ['stage']),
  open('l02', 2, ['bird']),
  hidden('l03', 3),
];

describe('lessonStatus', () => {
  test('the first lesson is open, the rest locked until the one before is done', () => {
    const states = new Map<string, LessonState>();
    expect(lessons.map((l) => lessonStatus(lessons, l.id, states, 'student'))).toEqual([
      'open',
      'locked',
      'locked',
      'hidden',
    ]);
    states.set('l00', done());
    expect(lessonStatus(lessons, 'l01', states, 'student')).toBe('open');
    expect(lessonStatus(lessons, 'l00', states, 'student')).toBe('done');
  });

  test('the coach can open every lesson that is not hidden', () => {
    const s = new Map<string, LessonState>();
    expect(lessonStatus(lessons, 'l02', s, 'coach')).toBe('open');
    expect(lessonStatus(lessons, 'l03', s, 'coach')).toBe('hidden');
  });
});

test('a draft lesson is hidden from children but open for the coach', () => {
  const draft: LessonHead = { ...open('l01', 1), draft: true };
  const list = [open('l00', 0), draft];
  const s = new Map([['l00', done()]]);
  expect(lessonStatus(list, 'l01', s, 'student')).toBe('hidden');
  expect(lessonStatus(list, 'l01', s, 'coach')).toBe('open');
});

describe('review lessons (ADR 0016): always open, never in the way', () => {
  const review = (id: string, order: number): LessonHead => ({ ...open(id, order), review: true });
  // Bay Qua Khe after Vườn Code: l00, then l01–l02 are review, l03 must wait for l00 only.
  const list = [open('l00', 0), review('l01', 1), review('l02', 2), open('l03', 3)];

  test('a review lesson is open before anything is done', () => {
    const s = new Map<string, LessonState>();
    expect(lessonStatus(list, 'l01', s, 'student')).toBe('open');
    expect(lessonStatus(list, 'l02', s, 'student')).toBe('open');
  });

  test('the next required lesson waits for the last required one, skipping review lessons', () => {
    const s = new Map<string, LessonState>();
    expect(lessonStatus(list, 'l03', s, 'student')).toBe('locked');
    s.set('l00', done());
    expect(lessonStatus(list, 'l03', s, 'student')).toBe('open');
  });

  test('a review lesson the child finished is done', () => {
    const s = new Map([['l01', done()]]);
    expect(lessonStatus(list, 'l01', s, 'student')).toBe('done');
  });
});

test('litRoadmap lights the parts of finished lessons only', () => {
  const states = new Map([
    ['l01', done()],
    ['l02', emptyLessonState()],
  ]);
  expect([...litRoadmap(lessons, states)]).toEqual(['stage']);
});
