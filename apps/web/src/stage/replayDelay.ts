const PER_EVENT_MS = 30;
const MAX_TOTAL_MS = 3000;

/** Script-mode replay speed: 30 ms per drawing so order is visible, but never longer than 3 s in all (review I3). */
export function replayDelay(events: number): number {
  if (events <= 0) return PER_EVENT_MS;
  return Math.min(PER_EVENT_MS, MAX_TOTAL_MS / events);
}

const TURTLE_STEP_MS = 120;
const TURTLE_MAX_TOTAL_MS = 8000;

/** 🐢 Turtle replay (ADR 0015): the wait after each turtle step, slow enough to follow, never over 8 s in all. */
export function turtleDelay(steps: number): number {
  if (steps <= 0) return TURTLE_STEP_MS;
  return Math.min(TURTLE_STEP_MS, TURTLE_MAX_TOTAL_MS / steps);
}
