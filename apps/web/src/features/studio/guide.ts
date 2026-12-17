import type { StudioGuide } from '@pyquest/content-schema';

/**
 * 🪜 Vẽ từng bước (spec 2026-12-17): place 0 is the look step, places 1…n the guide's steps, n + 1 the free last
 * step. A drawing keeps its place in `studio.step`.
 */
export type GuidePlace = { kind: 'look' } | { kind: 'step'; index: number } | { kind: 'finale' };

/** "Giống bước này" from this score up shows ✓; the next step is open either way (the studio does not grade). */
export const PASS = 70;

export const passed = (score: number): boolean => score >= PASS;

export const guideLength = (g: StudioGuide): number => g.steps.length + 2;

/** A saved place, whole and inside the guide (a guide may have lost steps since). */
export function clampStep(g: StudioGuide, step: number | undefined): number {
  const n = Math.floor(step ?? 0);
  return Math.min(Math.max(n, 0), guideLength(g) - 1);
}

export function stageOf(g: StudioGuide, place: number): GuidePlace {
  if (place <= 0) return { kind: 'look' };
  if (place > g.steps.length) return { kind: 'finale' };
  return { kind: 'step', index: place - 1 };
}

const lastCode = (g: StudioGuide): string => g.steps[g.steps.length - 1]?.code ?? g.start;

/**
 * The code of the model at a place (`now`) and of the place before it (`before`): the shapes `before` draws are the
 * done ones, the rest are this step's. The look and last steps show the whole picture, none of it done.
 */
export function modelCode(g: StudioGuide, place: number): { now: string; before: string } {
  const p = stageOf(g, place);
  if (p.kind !== 'step') return { now: lastCode(g), before: g.start };
  return {
    now: g.steps[p.index]?.code ?? lastCode(g),
    before: p.index === 0 ? g.start : (g.steps[p.index - 1]?.code ?? g.start),
  };
}
