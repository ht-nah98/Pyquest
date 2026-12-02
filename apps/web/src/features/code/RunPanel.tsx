import type { Goal } from '@pyquest/content-schema';
import type { RunResult } from '@pyquest/runtime';
import type { GoalResult } from '@pyquest/checker';
import { problemOf } from '../../runtime/broken';

/** How Python itself would print the value: True/False, text in quotes. */
export function pythonRepr(v: number | string | boolean): string {
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  return typeof v === 'string' ? `"${v}"` : String(v);
}

/** Values at one turtle step (ADR 0015); vars null once the replay is over. count: steps shown in this run. */
export type StepValues = {
  vars: Readonly<Record<string, number | string | boolean>> | null;
  count: number;
};

/**
 * Variable values from the last run: what replaces a log (spec §1). While the turtle walks, the values at the
 * step on screen instead (👣), so the child sees i grow loop after loop.
 */
export function VarWatch({ result, step }: { result: RunResult | null; step?: StepValues }) {
  const now = step?.vars ?? null;
  const vars = Object.entries(now ?? result?.vars ?? {});
  if (vars.length === 0) return null;
  return (
    <div
      className="max-h-[3.25rem] overflow-y-auto rounded-[8px] bg-paper-2 px-2 py-1 font-code text-sm"
      data-testid="var-watch"
      data-steps={step?.count ?? 0}
    >
      {now !== null && <span className="mr-2 font-sans font-bold">👣 Bước này:</span>}
      {vars.map(([k, v]) => (
        <span key={k} className="mr-3 inline-block">
          {k} = <b>{pythonRepr(v)}</b>
        </span>
      ))}
    </div>
  );
}

export function GoalList({
  goals,
  results,
}: {
  goals: readonly Goal[];
  results: readonly GoalResult[];
}) {
  return (
    <ul className="flex flex-col gap-1 text-[15px]" data-testid="goals">
      {goals.map((g) => {
        const ok = results.find((r) => r.id === g.id)?.ok === true;
        return (
          <li key={g.id} data-ok={ok} data-testid={`goal-${g.id}`}>
            {ok ? '✅' : '⬜'} {g.label}
          </li>
        );
      })}
    </ul>
  );
}

export function ErrorBubble({ result }: { result: RunResult | null }) {
  const problem = result === null ? null : problemOf(result);
  if (result === null || problem === null) return null;
  return (
    <p
      className="rounded-[8px] border-2 border-oops bg-oops-soft px-3 py-2"
      data-testid="run-error"
    >
      {result.error === undefined ? '⏹' : '⚠️'} {problem}
    </p>
  );
}
