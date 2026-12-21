import type { TraceStep, Val } from '@pyquest/runtime';

/** A value the way Python would print it: True/False/None, text in quotes, lists in brackets. */
export function formatVal(v: Val | undefined): string {
  if (v === undefined) return '';
  if (v === null) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'string') return `"${v}"`;
  if (typeof v === 'number') return String(v);
  if (Array.isArray(v)) return `[${v.map(formatVal).join(', ')}]`;
  return v.repr;
}

/** A JSON value from a test (args, expect) as a Val: tests hold only JSON. */
export const asVal = (v: unknown): Val => v as Val;

/** sum_to(3, 4): a call as the child would write it. */
export const callText = (fn: string, args: readonly unknown[]): string =>
  `${fn}(${args.map((a) => formatVal(asVal(a))).join(', ')})`;

/** The variables that are new or different at step i, compared with the step before. */
export function changedAt(steps: readonly TraceStep[], i: number): Set<string> {
  const now = steps[i]?.vars ?? {};
  const before = i > 0 ? (steps[i - 1]?.vars ?? {}) : {};
  return new Set(
    Object.keys(now).filter((k) => JSON.stringify(now[k]) !== JSON.stringify(before[k])),
  );
}

/** Cấp 2 · dãy ô: longer lists and words stay as text in a box. */
export const MAX_CELLS = 30;

/** A list's items or a word's letters, one per cell; null when the value is not shown as cells. */
export function asCells(v: Val | undefined): Val[] | null {
  if (typeof v === 'string') {
    const letters = Array.from(v);
    return letters.length <= MAX_CELLS ? letters : null;
  }
  if (Array.isArray(v)) return v.length <= MAX_CELLS ? v : null;
  return null;
}

/** The cells of name that are new or different at step i. The first step shows the list, it does not flash. */
export function changedCells(steps: readonly TraceStep[], i: number, name: string): Set<number> {
  if (i === 0) return new Set();
  const now = asCells(steps[i]?.vars[name]);
  const before = asCells(steps[i - 1]?.vars[name]);
  if (now === null || before === null) return new Set();
  const out = new Set<number>();
  now.forEach((v, k) => {
    if (k >= before.length || JSON.stringify(v) !== JSON.stringify(before[k])) out.add(k);
  });
  return out;
}

/** Every variable that appears in the replay, in the order it first appears: the boxes keep their places. */
export function boxOrder(steps: readonly TraceStep[]): string[] {
  const seen: string[] = [];
  for (const s of steps) for (const k of Object.keys(s.vars)) if (!seen.includes(k)) seen.push(k);
  return seen;
}

/** The parameter names of fn in code: `def sum_to(n, k):` → ["n", "k"]. */
export function paramsOf(code: string, fn: string): string[] {
  const m = new RegExp(`^def ${fn}\\(([^)]*)\\)`, 'm').exec(code);
  const inside = m?.[1]?.trim() ?? '';
  return inside === '' ? [] : inside.split(',').map((s) => s.trim().split(/[=:]/)[0]?.trim() ?? '');
}

/**
 * What the child typed into a 🧪 box, as a Python value would be: 5, -2.5, True, "mèo" or 'mèo', [1, 2].
 * undefined when it is none of these.
 */
export function parseArg(text: string): unknown {
  const t = text.trim();
  if (/^-?\d+$/.test(t)) return Number(t);
  if (/^-?\d*\.\d+$/.test(t)) return Number(t);
  if (t === 'True') return true;
  if (t === 'False') return false;
  const quoted = /^(['"])(.*)\1$/s.exec(t);
  if (quoted !== null) return quoted[2];
  if (t.startsWith('[')) {
    try {
      return JSON.parse(
        t
          .replace(/\bTrue\b/g, 'true')
          .replace(/\bFalse\b/g, 'false')
          .replace(/'/g, '"'),
      ) as unknown;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

/**
 * The same comparison the grading does (runProblem's _same): True/False is not 1/0, numbers equal within 1e-9,
 * lists item by item. So the replay never says ✗ where ✓ Nộp said ✓.
 */
export function sameVal(got: Val | undefined, want: Val | undefined): boolean {
  if (got === undefined || want === undefined) return false;
  if (typeof got === 'boolean' || typeof want === 'boolean') return got === want;
  if (typeof got === 'number' && typeof want === 'number') {
    const scale = Math.max(Math.abs(got), Math.abs(want));
    return Math.abs(got - want) <= Math.max(1e-9 * scale, 1e-9);
  }
  if (Array.isArray(want))
    return (
      Array.isArray(got) && got.length === want.length && got.every((g, i) => sameVal(g, want[i]))
    );
  return JSON.stringify(got) === JSON.stringify(want);
}
