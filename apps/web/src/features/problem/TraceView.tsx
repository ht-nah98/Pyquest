import type { CellPointer, TraceStep, Val } from '@pyquest/runtime';
import { useEffect, useMemo, useState } from 'react';
import { asCells, boxOrder, changedAt, changedCells, formatVal, sameVal } from './values';

/** ▶ Phát speeds: milliseconds per step. */
const SPEEDS = [
  { label: '🐢', ms: 900 },
  { label: '🚶', ms: 450 },
  { label: '🐇', ms: 150 },
] as const;

/**
 * 👀 Xem code chạy (ADR 0019): the child's own function replayed one step at a time. Each variable is a box that
 * flashes when it changes; the line about to run is lit in the editor through onLine. No log anywhere.
 */
export function TraceView({
  steps,
  truncated = false,
  ret,
  expect,
  hasExpect = false,
  stopAt,
  onLine,
  big = false,
  cells = false,
}: {
  steps: readonly TraceStep[];
  truncated?: boolean;
  /** What the call returned, when it ended. */
  ret?: Val | undefined;
  /** The value the test wants, when there is a test. */
  expect?: Val | undefined;
  hasExpect?: boolean;
  /** 🎞️ traceQuiz: the replay may not go past this step (the quiz asks what comes next). */
  stopAt?: number;
  onLine?: (line: number | null) => void;
  big?: boolean;
  /** Cấp 2 · dãy ô (view "cells"): lists and words are a row of numbered cells. */
  cells?: boolean;
}) {
  const last = Math.max(0, stopAt ?? steps.length - 1);
  const [at, setAt] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const order = useMemo(() => boxOrder(steps.slice(0, last + 1)), [steps, last]);
  const step = steps[Math.min(at, last)];
  const changed = useMemo(() => changedAt(steps, at), [steps, at]);

  useEffect(() => {
    onLine?.(step?.line ?? null);
  }, [step, onLine]);
  // Gone (a new run, an error): the editor must not keep a lit line from it.
  useEffect(() => () => onLine?.(null), [onLine]);

  useEffect(() => {
    if (!playing || at >= last) return;
    const t = setTimeout(() => {
      setAt(at + 1);
      if (at + 1 >= last) setPlaying(false);
    }, SPEEDS[speed]?.ms ?? 450);
    return () => {
      clearTimeout(t);
    };
  }, [playing, at, last, speed]);

  if (step === undefined)
    return (
      <p className="m-auto text-center text-ink-soft" data-testid="trace-empty">
        Hàm chưa chạy dòng nào.
      </p>
    );

  const go = (i: number) => {
    setPlaying(false);
    setAt(Math.max(0, Math.min(last, i)));
  };
  const returned = 'ret' in step;
  const ok = hasExpect && sameVal(ret, expect);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3" data-testid="trace-view">
      <div className="flex min-h-0 flex-1 flex-wrap content-start gap-3 overflow-y-auto">
        {order.map((name) => {
          const has = name in step.vars;
          const row = cells && has ? asCells(step.vars[name]) : null;
          if (row !== null)
            return (
              <CellRow
                key={name}
                name={name}
                items={row}
                word={typeof step.vars[name] === 'string'}
                pointers={step.at?.[name] ?? []}
                changed={changedCells(steps, Math.min(at, last), name)}
                at={at}
                big={big}
              />
            );
          return (
            <div
              key={`${name}-${changed.has(name) ? String(at) : 'same'}`}
              className={`flex min-w-24 flex-col rounded-[12px] border-2 border-ink bg-white shadow-hard ${has ? '' : 'opacity-35'} ${has && changed.has(name) ? 'pq-flash' : ''}`}
              data-testid={`box-${name}`}
              data-changed={has && changed.has(name)}
            >
              <span className="border-b-2 border-ink/15 px-3 pt-1 font-code text-sm text-ink-soft">
                {name}
              </span>
              <span
                className={`px-3 pb-1 font-code font-bold ${big ? 'text-4xl' : 'text-2xl'}`}
                data-testid={`box-${name}-value`}
              >
                {has ? formatVal(step.vars[name]) : '·'}
              </span>
            </div>
          );
        })}
      </div>

      <p className="font-display text-lg" data-testid="trace-line">
        {returned ? (
          <>
            ↩ Dòng {step.line}: hàm trả về{' '}
            <b className="font-code" data-testid="trace-ret">
              {formatVal(step.ret)}
            </b>
            {hasExpect && (
              <span className={ok ? 'text-go' : 'text-oops'}>
                {ok ? ' ✓ đúng' : ` ✗ cần ${formatVal(expect)}`}
              </span>
            )}
          </>
        ) : (
          <>▶ Sắp chạy dòng {step.line}</>
        )}
      </p>
      {truncated && at === last && stopAt === undefined && (
        <p className="text-sm text-ink-soft" data-testid="trace-truncated">
          Code chạy quá nhiều bước: chỉ chiếu {steps.length} bước đầu.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <StepButton
          label="⏮"
          title="Về đầu"
          onClick={() => {
            go(0);
          }}
          disabled={at === 0}
        />
        <StepButton
          label="◀"
          title="Lùi một bước"
          onClick={() => {
            go(at - 1);
          }}
          disabled={at === 0}
          testId="trace-prev"
        />
        <StepButton
          label={playing ? '⏸' : '▶'}
          title={playing ? 'Dừng lại' : 'Phát'}
          onClick={() => {
            if (at >= last) setAt(0);
            setPlaying((p) => !p);
          }}
          testId="trace-play"
        />
        <StepButton
          label="▶|"
          title="Tiến một bước"
          onClick={() => {
            go(at + 1);
          }}
          disabled={at >= last}
          testId="trace-next"
        />
        <StepButton
          label="⏭"
          title="Tới cuối"
          onClick={() => {
            go(last);
          }}
          disabled={at >= last}
          testId="trace-end"
        />
        <input
          type="range"
          min={0}
          max={last}
          value={Math.min(at, last)}
          onChange={(e) => {
            go(Number(e.target.value));
          }}
          className="min-w-24 flex-1 accent-brand"
          aria-label="Tua tới bước"
          data-testid="trace-slider"
        />
        <span className="font-pixel text-xl" data-testid="trace-count">
          {Math.min(at, last) + 1}/{last + 1}
        </span>
        <span className="flex gap-1" role="radiogroup" aria-label="Tốc độ">
          {SPEEDS.map((s, i) => (
            <button
              key={s.label}
              type="button"
              role="radio"
              aria-checked={i === speed}
              onClick={() => {
                setSpeed(i);
              }}
              className={`size-9 rounded-full border-2 ${i === speed ? 'border-ink bg-sun' : 'border-transparent'}`}
            >
              {s.label}
            </button>
          ))}
        </span>
      </div>
    </div>
  );
}

/** One list or word as numbered cells; the cells a name points at are lit, with the name under them. */
function CellRow({
  name,
  items,
  word,
  pointers,
  changed,
  at,
  big,
}: {
  name: string;
  items: readonly Val[];
  word: boolean;
  pointers: readonly CellPointer[];
  changed: ReadonlySet<number>;
  at: number;
  big: boolean;
}) {
  const size = big ? 'min-w-14 h-14 text-3xl' : 'min-w-11 h-11 text-xl';
  return (
    <div className="flex w-full items-start gap-3" data-testid={`cells-${name}`}>
      <span className="pt-2 font-code text-sm text-ink-soft">{name}</span>
      {items.length === 0 ? (
        <span
          className={`flex ${size} items-center rounded-[10px] border-2 border-dashed border-ink/40 px-2 font-code text-ink-soft`}
          data-testid={`cells-${name}-empty`}
        >
          {word ? '""' : '[]'}
        </span>
      ) : (
        <ol className="flex flex-wrap gap-x-1 gap-y-2">
          {items.map((v, i) => {
            const names = pointers.filter((p) => p.index === i).map((p) => p.name);
            const lit = names.length > 0;
            return (
              <li key={i} className="flex flex-col items-center">
                <span
                  key={changed.has(i) ? `c${String(at)}` : 'same'}
                  className={`flex ${size} items-center justify-center rounded-[8px] border-2 border-ink px-1 font-code font-bold ${lit ? 'bg-sun' : 'bg-white'} ${changed.has(i) ? 'pq-flash' : ''}`}
                  data-testid={`cell-${name}-${String(i)}`}
                  data-lit={lit}
                >
                  {word && typeof v === 'string' ? v : formatVal(v)}
                </span>
                <span className="font-code text-xs text-ink-soft">{i}</span>
                {lit && (
                  <span
                    className="font-code text-sm font-bold text-brand"
                    data-testid={`cell-${name}-${String(i)}-names`}
                  >
                    ↑{names.join(',')}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function StepButton({
  label,
  title,
  onClick,
  disabled = false,
  testId,
}: {
  label: string;
  title: string;
  onClick: () => void;
  disabled?: boolean;
  testId?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className="min-h-11 min-w-11 rounded-[10px] border-2 border-ink bg-paper px-2 font-display text-lg font-extrabold shadow-hard active:translate-y-[2px] active:shadow-none disabled:opacity-40"
      data-testid={testId}
    >
      {label}
    </button>
  );
}
