import type { Problem } from '@pyquest/content-schema';
import type { LessonState } from '../../storage/store';

/** 🏆 Level 3 is a challenge: open like the others, but never in the way (HLV, 16/12/2026). */
export const isChallenge = (p: Pick<Problem, 'level'>): boolean => p.level === 3;

/** The problems a person sees: a draft one (not yet approved by the coach) only for the coach. */
export function visibleProblems(all: readonly Problem[], isCoach: boolean): Problem[] {
  return all.filter((p) => isCoach || p.draft !== true);
}

/** A problem opens when every problem before it that is not a challenge is done. */
export function isProblemOpen(
  all: readonly Pick<Problem, 'id' | 'level'>[],
  done: readonly string[],
  index: number,
): boolean {
  return all.slice(0, Math.max(0, index)).every((p) => isChallenge(p) || done.includes(p.id));
}

/** The code step is done (the slides go on, the next lesson opens) when every problem but the challenges is. */
export function requiredDone(
  all: readonly Pick<Problem, 'id' | 'level'>[],
  done: readonly string[],
): boolean {
  return all.every((p) => isChallenge(p) || done.includes(p.id));
}

/**
 * The problem to show: the requested one (?ex=) if open (the coach may open any); else the one open last time,
 * else the first open one not done, else the first.
 */
export function pickProblem(
  all: readonly Problem[],
  state: Pick<LessonState, 'exercise' | 'exercisesDone'>,
  requested: string | undefined,
  isCoach: boolean,
): Problem {
  const done = state.exercisesDone ?? [];
  const at = all.findIndex((p) => p.id === requested);
  const want = all[at];
  if (want !== undefined && (isCoach || isProblemOpen(all, done, at))) return want;
  const lastAt = all.findIndex((p) => p.id === state.exercise);
  const last = all[lastAt];
  if (last !== undefined && (isCoach || isProblemOpen(all, done, lastAt))) return last;
  const first = all[0];
  if (first === undefined) throw new Error('a lesson with problems has at least one');
  return all.find((p, i) => !done.includes(p.id) && isProblemOpen(all, done, i)) ?? first;
}
