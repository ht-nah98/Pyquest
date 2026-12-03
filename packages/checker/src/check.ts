import type { GameTest, Goal } from '@pyquest/content-schema';
import type { DrawEvent, GameInput, RunResult, StageSize } from '@pyquest/runtime';
import { likeness } from './likeness';
import { rasterize, type SpriteSizes } from './raster';

// Same as DEFAULT_STAGE in @pyquest/runtime; importing a value from there would pull Pyodide in.
const DEFAULT_STAGE: StageSize = { width: 400, height: 600 };

export type GoalResult = { id: string; ok: boolean };

type Vars = RunResult['vars'];

/**
 * Extra runs some goals compare against: the program with its variable moved, and the solution.
 * stage: the course's stage (ADR 0009); 400 × 600 when absent.
 */
export type CheckExtra = {
  shifted?: RunResult;
  expected?: RunResult;
  stage?: StageSize;
  /** Picture sizes for 'matches' (the library's manifest); an unknown picture counts as 24 × 24. */
  sprites?: SpriteSizes;
};

/** 'matches' passes from this likeness on (spec 2026-11-26 lesson-likeness, HLV's choice). */
export const MATCH_PASS = 90;

/** How much a run's last picture looks like the solution's, 0–100; 0 when the run broke. */
export function matchScore(r: RunResult, expected: RunResult, extra: CheckExtra = {}): number {
  if (r.error !== undefined || expected.error !== undefined) return 0;
  const stage = extra.stage ?? DEFAULT_STAGE;
  const same = (a: string, b: string) => a === b;
  return likeness(
    rasterize(r.events, stage, extra.sprites),
    rasterize(expected.events, stage, extra.sprites),
    same,
    (c) => c,
  );
}

/**
 * Pure: grades a finished run against a lesson's goals. Never runs Python itself.
 * extra.shifted: the program run again through shiftSource ('shifts'); extra.expected: the solution's run
 * ('matches').
 */
export function checkGoals(
  goals: readonly Goal[],
  result: RunResult & { varsByFrame?: readonly Vars[] },
  extra: CheckExtra = {},
): GoalResult[] {
  return goals.map((goal) => ({ id: goal.id, ok: meets(goal, result, extra) }));
}

/** The last map a run drew, as text to compare; undefined when it drew none. */
function lastMap(events: readonly DrawEvent[]): string | undefined {
  const maps = events.filter((e) => e.t === 'map');
  const m = maps[maps.length - 1];
  return m === undefined ? undefined : JSON.stringify([m.x, m.y, m.cols, m.rows, m.cells]);
}

/** True when a goal compares with the solution's picture, so the solution must be run too. */
export function needsExpected(goals: readonly Goal[]): boolean {
  return goals.some((g) => g.kind === 'matches' || g.kind === 'sameMap');
}

/** Goals that need a second run of the program (see shiftSource). */
export function needsShiftedRun(
  goals: readonly Goal[],
): Extract<Goal, { kind: 'shifts' }> | undefined {
  return goals.find((g) => g.kind === 'shifts');
}

/**
 * The program with its one "name = number" line changed to number + by, or undefined when there is not
 * exactly one such line. Used to check the drawing really follows the variable.
 */
export function shiftSource(code: string, name: string, by: number): string | undefined {
  // "x = 100", "x=100", "x = 100  # vàng" (review M1); only the number changes.
  const re = new RegExp(`^(${name}\\s*=\\s*)(-?\\d+(?:\\.\\d+)?)([ \\t]*(?:#.*)?)$`, 'gm');
  const hits = [...code.matchAll(re)];
  const hit = hits[0];
  if (hits.length !== 1 || hit?.[1] === undefined || hit[2] === undefined) return undefined;
  const start = hit.index + hit[1].length;
  return `${code.slice(0, start)}${String(Number(hit[2]) + by)}${code.slice(start + hit[2].length)}`;
}

/**
 * "bird" matches the picture bird and every picture whose id starts with "bird-": bird-cu, bird-rong…
 * Only the id counts, not the manifest's group: "mob" matches mob-bat, never boss-1 (its own prefix).
 */
const inGroup = (picture: string, group: string) =>
  picture === group || picture.startsWith(`${group}-`);

type Shape = { t: string; x: number; y: number; rest: string };

/** Points after the first, as offsets from (x, y): moving the whole shape changes only its place. */
const offsets = (x: number, y: number, points: readonly (readonly [number, number])[]): string =>
  points.map(([px, py]) => `${String(px - x)},${String(py - y)}`).join(' ');

/** A shape's fill colour and, when it has one, its outline colour (ADR 0013). */
const paint = (e: { color: string; border?: string }) =>
  e.border === undefined ? e.color : `${e.color} border ${e.border}`;

/**
 * The visible pieces of a run (boxes, pictures, words, circles, lines, shapes) for comparing two drawings.
 * (x, y) is a piece's place: a line's start, a shape's first corner; the rest of it is kept relative to that.
 */
function pieces(events: readonly DrawEvent[]): Shape[] {
  const out: Shape[] = [];
  for (const e of events) {
    if (e.t === 'rect')
      out.push({ t: e.t, x: e.x, y: e.y, rest: `${String(e.w)}x${String(e.h)} ${paint(e)}` });
    else if (e.t === 'ellipse')
      out.push({ t: e.t, x: e.x, y: e.y, rest: `${String(e.w)}x${String(e.h)} ${paint(e)}` });
    else if (e.t === 'arc')
      out.push({
        t: e.t,
        x: e.x,
        y: e.y,
        rest: `${String(e.r)} ${String(e.start)} ${String(e.end)} ${String(e.width)} ${e.color}`,
      });
    else if (e.t === 'sprite')
      out.push({
        t: e.t,
        x: e.x,
        y: e.y,
        rest: `${e.sprite} ${String(e.frame)} ${String(e.flip ?? false)} ${String(e.scale ?? 1)} ${String(e.mirror ?? false)}`,
      });
    else if (e.t === 'text')
      out.push({ t: e.t, x: e.x, y: e.y, rest: `${e.text} ${String(e.size)}` });
    else if (e.t === 'circle')
      out.push({ t: e.t, x: e.x, y: e.y, rest: `${String(e.r)} ${paint(e)}` });
    else if (e.t === 'line')
      out.push({
        t: e.t,
        x: e.x1,
        y: e.y1,
        rest: `${offsets(e.x1, e.y1, [[e.x2, e.y2]])} ${String(e.width)} ${e.color}`,
      });
    else if (e.t === 'polygon') {
      const [x, y] = e.points[0] ?? [0, 0];
      out.push({ t: e.t, x, y, rest: `${offsets(x, y, e.points.slice(1))} ${paint(e)}` });
    }
  }
  return out;
}

/** The ids of a call and every call made inside it. */
function family(r: RunResult, root: number): Set<number> {
  const ids = new Set([root]);
  for (const c of r.calls) if (c.parent !== null && ids.has(c.parent)) ids.add(c.id);
  return ids;
}

/** Where one call's first piece was drawn. */
function placeOf(r: RunResult, callId: number): string {
  const ids = family(r, callId);
  const first = pieces(
    r.events.filter((e) => e.t !== 'frame' && e.by !== undefined && ids.has(e.by)),
  )[0];
  return first === undefined ? '' : `${String(first.x)} ${String(first.y)}`;
}

/** One call's drawing, moved so its first piece sits at (0, 0). */
function shapeOf(r: RunResult, callId: number): string | undefined {
  const ids = family(r, callId);
  const own = pieces(
    r.events.filter((e) => e.t !== 'frame' && e.by !== undefined && ids.has(e.by)),
  );
  const first = own[0];
  if (first === undefined) return undefined;
  return own
    .map((p) => `${p.t} ${String(p.x - first.x)} ${String(p.y - first.y)} ${p.rest}`)
    .join('|');
}

/** Splits a run into frames at each 'frame' event; a script run is one frame. */
export function framesOf(events: readonly DrawEvent[]): DrawEvent[][] {
  const frames: DrawEvent[][] = [[]];
  for (const e of events) {
    if (e.t === 'frame') frames.push([]);
    else frames[frames.length - 1]?.push(e);
  }
  if (frames.length > 1 && frames[frames.length - 1]?.length === 0) frames.pop();
  return frames;
}

/** Position of the first copy of a sprite in each frame (undefined if not drawn that frame). */
function track(r: RunResult, sprite: string, axis: 'x' | 'y'): (number | undefined)[] {
  return framesOf(r.events).map((f) => {
    const e = f.find((x) => x.t === 'sprite' && inGroup(x.sprite, sprite));
    return e?.t === 'sprite' ? e[axis] : undefined;
  });
}

const defined = (xs: (number | undefined)[]): number[] => xs.filter((v) => v !== undefined);

/** One variable against a goal's value; a missing variable, or a size compared with a word, never passes. */
function compares(goal: Extract<Goal, { kind: 'varCompare' }>, vars: Vars): boolean {
  const v = vars[goal.name];
  if (v === undefined) return false;
  if (goal.op === '!=') return v !== goal.value;
  if (typeof v !== 'number' || typeof goal.value !== 'number') return false;
  return goal.op === '>=' ? v >= goal.value : v <= goal.value;
}

function meets(
  goal: Goal,
  r: RunResult & { varsByFrame?: readonly Vars[] },
  extra: CheckExtra,
): boolean {
  const { shifted, expected, stage = DEFAULT_STAGE } = extra;
  switch (goal.kind) {
    case 'matches':
      return expected !== undefined && matchScore(r, expected, extra) >= MATCH_PASS;
    case 'sameMap': {
      if (expected === undefined || r.error !== undefined) return false;
      const mine = lastMap(r.events);
      const want = lastMap(expected.events);
      return mine !== undefined && want !== undefined && mine === want;
    }
    case 'drewRects': {
      const at = goal.at;
      return framesOf(r.events).some((f) => {
        const boxes = f.filter(
          (e) => e.t === 'rect' && !(e.w >= stage.width && e.h >= stage.height),
        );
        return (
          boxes.length >= goal.min &&
          (at === undefined || boxes.some((e) => e.t === 'rect' && e.x === at[0] && e.y === at[1]))
        );
      });
    }
    case 'called': {
      const calls = r.calls.filter((c) => c.name === goal.name);
      const count =
        goal.distinct === true
          ? new Set(calls.map((c) => JSON.stringify(c.args))).size
          : calls.length;
      return count >= (goal.min ?? 1);
    }
    case 'sameShape': {
      const calls = r.calls.filter((c) => c.name === goal.name);
      const shapes = calls.map((c) => shapeOf(r, c.id));
      // The same picture, and really moved: a def that ignores its parameters draws every copy in one
      // place (review I1).
      const places = new Set(calls.map((c) => placeOf(r, c.id)));
      return (
        shapes.length >= 2 &&
        shapes.every((s) => s !== undefined && s === shapes[0]) &&
        places.size >= 2
      );
    }
    case 'shifts': {
      if (shifted === undefined || shifted.error !== undefined) return false;
      const a = pieces(r.events);
      const b = pieces(shifted.events);
      if (a.length === 0 || a.length !== b.length) return false;
      // Every piece must move by exactly that much: one left behind was typed as a fixed number.
      return a.every((p, i) => {
        const q = b[i];
        if (q === undefined || q.t !== p.t || q.rest !== p.rest) return false;
        const d = goal.axis === 'x' ? q.x - p.x : q.y - p.y;
        const other = goal.axis === 'x' ? q.y - p.y : q.x - p.x;
        return d === goal.by && other === 0;
      });
    }
    case 'moves': {
      const pos = defined(track(r, goal.sprite, goal.axis));
      const first = pos[0];
      const last = pos[pos.length - 1];
      return first !== undefined && last !== undefined && (last - first) * goal.dir > 0;
    }
    case 'staysWithin': {
      const all = track(r, goal.sprite, goal.axis);
      const pos = defined(
        goal.frames === undefined ? all : all.slice(goal.frames[0], goal.frames[1] + 1),
      );
      return (
        pos.length > 0 &&
        pos.every(
          (v) =>
            (goal.min === undefined || v >= goal.min) && (goal.max === undefined || v <= goal.max),
        )
      );
    }
    case 'risesAfterTap': {
      const ys = track(r, goal.sprite, 'y');
      return goal.taps.some((t) => {
        const before = ys[t - 1];
        const after = ys[t + 2] ?? ys[t + 1];
        return before !== undefined && after !== undefined && after < before;
      });
    }
    case 'speedsUp': {
      // Compare the average step of the first and the last third of the movement.
      const pos = defined(track(r, goal.sprite, goal.axis));
      const steps = pos.slice(1).map((v, i) => Math.abs(v - (pos[i] ?? v)));
      if (steps.length < 3) return false;
      const third = Math.max(1, Math.floor(steps.length / 3));
      const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
      return avg(steps.slice(-third)) > avg(steps.slice(0, third)) + 1e-9;
    }
    case 'distinctCount': {
      const values = new Set<number>();
      for (const e of r.events)
        if (e.t === 'sprite' && inGroup(e.sprite, goal.sprite)) values.add(e[goal.axis]);
      return values.size >= goal.min;
    }
    case 'played':
      return goal.sound !== undefined
        ? r.events.filter((e) => e.t === 'sound' && e.name === goal.sound).length >= (goal.min ?? 1)
        : r.events.some(
            (e) =>
              e.t === 'music' && e.name !== null && (goal.music === '*' || e.name === goal.music),
          );
    case 'drewText':
      return r.events.some((e) => e.t === 'text' && e.text === goal.text);
    case 'drewCount':
      return framesOf(r.events).some(
        (f) =>
          f.filter((e) => e.t === 'sprite' && inGroup(e.sprite, goal.sprite)).length >= goal.min,
      );
    case 'noError':
      return r.error === undefined && !r.stoppedByLimit;
    case 'printed':
      return r.events.some((e) => e.t === 'say' && e.text.trim() === goal.text.trim());
    case 'drew': {
      const tolerance = goal.tolerance ?? 0;
      return r.events.some(
        (e) =>
          e.t === 'sprite' &&
          inGroup(e.sprite, goal.sprite) &&
          (goal.customImage !== true || e.sprite !== goal.sprite) &&
          (goal.at === undefined ||
            (Math.abs(e.x - goal.at[0]) <= tolerance && Math.abs(e.y - goal.at[1]) <= tolerance)),
      );
    }
    case 'varEquals':
      return r.vars[goal.name] === goal.value;
    case 'varCompare':
      return goal.when === 'ever' && r.varsByFrame !== undefined
        ? r.varsByFrame.some((vars) => compares(goal, vars))
        : compares(goal, r.vars);
  }
}

export type GameApi = {
  start: () => Promise<RunResult>;
  step: (input: GameInput) => RunResult | Promise<RunResult>;
};

/**
 * A game test run: every frame joined; lastFrameFrom = id of the first call made in the last frame,
 * varsByFrame = the variables after each frame ('varCompare' with when: 'ever').
 */
export type GameTestResult = RunResult & { lastFrameFrom: number; varsByFrame: Vars[] };

/**
 * What the player does in one frame of the test, as the page would send it (GameInputs): a tap, a Space
 * that goes down and a click all count as a tap; a click is also where the mouse is from then on.
 */
export function testInput(test: GameTest, frame: number): GameInput {
  const keys = new Set<string>();
  let tapped = test.taps.includes(frame);
  for (const k of test.keys ?? []) {
    if (frame < k.from || frame > k.to) continue;
    keys.add(k.key);
    if (k.key === 'space' && frame === k.from) tapped = true;
  }
  const input: GameInput = { keys: [], tapped };
  // The latest click so far; of two on one frame, the one listed last (like the page).
  let last: { frame: number; x: number; y: number } | undefined;
  for (const c of test.clicks ?? [])
    if (c.frame <= frame && (last === undefined || c.frame >= last.frame)) last = c;
  if (last !== undefined) {
    input.pointer = { x: last.x, y: last.y };
    if (last.frame === frame) {
      input.clicked = true;
      input.tapped = true;
      keys.add('space');
    }
  }
  input.keys = [...keys];
  return input;
}

/**
 * The automatic test of a game-mode program: start it, play the scheduled frames (taps, keys and clicks)
 * and join the frames into one result the goals can judge. Same on Node and in the page.
 * Each frame numbers its calls from 0, so they are renumbered here to stay unique across frames.
 */
export async function runGameTest(api: GameApi, test: GameTest): Promise<GameTestResult> {
  const start = await api.start();
  if (start.error !== undefined || start.stoppedByLimit)
    return { ...start, lastFrameFrom: 0, varsByFrame: [] };
  // Drawing done while the module loads belongs to no frame: frame 0 is the first update(). Its sounds count:
  // play_music("…") at the top of the file is how a game starts its tune.
  const all: GameTestResult = {
    events: start.events.filter((e) => e.t === 'sound' || e.t === 'music'),
    vars: start.vars,
    stoppedByLimit: false,
    calls: [],
    lastFrameFrom: 0,
    varsByFrame: [],
  };
  for (let f = 0; f < test.frames; f++) {
    const r = await api.step(testInput(test, f));
    const offset = all.calls.length;
    all.lastFrameFrom = offset;
    for (const c of r.calls)
      all.calls.push({
        ...c,
        id: c.id + offset,
        parent: c.parent === null ? null : c.parent + offset,
      });
    for (const e of r.events)
      all.events.push(e.t !== 'frame' && e.by !== undefined ? { ...e, by: e.by + offset } : e);
    if (r.callsTruncated === true) all.callsTruncated = true;
    all.vars = r.vars;
    all.varsByFrame.push(r.vars);
    if (r.error !== undefined) return { ...all, error: r.error };
    if (r.stoppedByLimit) return { ...all, stoppedByLimit: true };
  }
  return all;
}
