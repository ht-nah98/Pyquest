import type { LessonHead } from '@pyquest/content-schema';
import type { LessonState, Role } from '../../storage/store';

export type LessonStatus = 'hidden' | 'locked' | 'open' | 'done';

/**
 * A child opens lessons in order; the coach may open any lesson that is ready (spec §5). A review lesson is always
 * open and never in the way: the next lesson waits for the last lesson before it that is not a review (ADR 0016).
 */
export function lessonStatus(
  lessons: readonly LessonHead[],
  lessonId: string,
  states: ReadonlyMap<string, LessonState>,
  role: Role,
): LessonStatus {
  const index = lessons.findIndex((l) => l.id === lessonId);
  const lesson = lessons[index];
  if (lesson === undefined || lesson.hidden === true) return 'hidden';
  if (lesson.draft === true && role !== 'coach') return 'hidden';
  if (states.get(lessonId)?.done === true) return 'done';
  if (role === 'coach' || index === 0 || lesson.review === true) return 'open';
  const before = lessons
    .slice(0, index)
    .reverse()
    .find((l) => l.review !== true);
  return before === undefined || states.get(before.id)?.done === true ? 'open' : 'locked';
}

/** Roadmap parts that light up: everything the finished lessons built. */
export function litRoadmap(
  lessons: readonly LessonHead[],
  states: ReadonlyMap<string, LessonState>,
): Set<string> {
  const lit = new Set<string>();
  for (const l of lessons) {
    if (states.get(l.id)?.done === true) for (const id of l.unlocksRoadmap) lit.add(id);
  }
  return lit;
}
