import type { Problem, ProblemTest } from '@pyquest/content-schema';
import type { ProblemRun, ProblemTrace } from '@pyquest/runtime';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useSession } from '../../app/session';
import { catalog } from '../../content/catalog';
import { python, usePyStatus } from '../../runtime/client';
import { uiSound } from '../../stage/sound';
import { changeTime, type LessonState } from '../../storage/store';
import { Button } from '../../ui/Button';
import { TopBar } from '../../ui/TopBar';
import { PythonPane, type PythonPaneHandle } from '../code/PythonPane';
import { RunButton } from '../code/RunButton';
import { useLessonState } from '../lesson/useLessonState';
import { ProblemBar } from './ProblemBar';
import { isChallenge, isProblemOpen, pickProblem, requiredDone, visibleProblems } from './progress';
import { TraceView } from './TraceView';
import { asVal, callText, formatVal } from './values';

const MAIN = 'main.py';

/** What a forbidden command means for the child, and what to use instead (spec 2026-12-16 §5.6). */
const INSTEAD: Record<string, string> = {
  str: 'Tách chữ số bằng % 10 và // 10 nhé.',
};

/** The child's code for a problem, else its starter. */
export const codeOf = (state: LessonState, p: Problem): string =>
  state.exercises?.[p.id]?.files[MAIN] ?? p.starter;

/** Tư Duy Code (ADR 0019): the problems of one lesson; ?ex= picks one. */
export function ProblemLesson({ lessonId }: { lessonId: string }) {
  const lesson = catalog.openLesson(lessonId);
  const { state, update } = useLessonState(lessonId);
  const [params] = useSearchParams();
  const isCoach = useSession().profile?.role === 'coach';
  if (lesson?.problems === undefined || state === null) return null;
  const all = visibleProblems(lesson.problems, isCoach);
  const problem = pickProblem(all, state, params.get('ex') ?? undefined, isCoach);
  return (
    <ProblemEditor
      key={problem.id}
      lessonId={lessonId}
      problem={problem}
      all={all}
      state={state}
      update={update}
      isCoach={isCoach}
    />
  );
}

type Update = ReturnType<typeof useLessonState>['update'];

/** The replay on screen: which call, what it should return, and how it went. */
type Shown = { args: unknown[]; test: ProblemTest | undefined; trace: ProblemTrace };

/** The last ▶ Chạy thử / ✓ Nộp: which tests ran and how. */
type Graded = { kind: 'try' | 'submit'; tests: ProblemTest[]; run: ProblemRun };

function ProblemEditor({
  lessonId,
  problem: p,
  all,
  state,
  update,
  isCoach,
}: {
  lessonId: string;
  problem: Problem;
  all: Problem[];
  state: LessonState;
  update: Update;
  isCoach: boolean;
}) {
  const lesson = catalog.openLesson(lessonId);
  const pane = useRef<PythonPaneHandle>(null);
  const examples = p.tests.filter((t) => t.shown === true);
  const [graded, setGraded] = useState<Graded | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  /** The code changed since the test dots / the replay on screen were made. */
  const [stale, setStale] = useState(false);
  const [traceStale, setTraceStale] = useState(false);
  const [running, setRunning] = useState(false);
  /** Each edit bumps version; each run takes a runId: an older run never overwrites a newer one (review 16/12). */
  const version = useRef(0);
  const runId = useRef(0);
  const [runs, setRuns] = useState(0);
  const [hints, setHints] = useState(0);
  /** The call the replay shows: an example, or a hidden test the child failed. */
  const [traceArgs, setTraceArgs] = useState<unknown[]>(
    (p.tests[p.traceTest]?.shown === true ? p.tests[p.traceTest] : examples[0])?.args ?? [],
  );
  const code = codeOf(state, p);
  const codeRef = useRef(code);
  useEffect(() => {
    codeRef.current = code;
  });
  const done = state.exercisesDone ?? [];
  const status = usePyStatus();

  useEffect(
    () => () => {
      runId.current++;
    },
    [],
  );

  useEffect(() => {
    void python.warmUp().catch(() => undefined);
    if (state.exercise !== p.id) update({ exercise: p.id });
    // Once, when the problem opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveCode = (text: string) => {
    version.current++;
    setStale(true);
    setTraceStale(true);
    update((s) => {
      const before = s.exercises?.[p.id];
      return {
        exercises: {
          ...s.exercises,
          [p.id]: { files: { [MAIN]: text }, changedAt: changeTime(before?.changedAt) },
        },
      };
    });
  };

  const onLine = useCallback((line: number | null) => {
    pane.current?.highlight(line, 'select');
  }, []);

  const testFor = (args: unknown[]) =>
    p.tests.find((t) => JSON.stringify(t.args) === JSON.stringify(args));

  /** Runs tests (maybe none) and replays args; returns the run, or null when stopped. */
  const go = async (tests: ProblemTest[], args: unknown[]): Promise<ProblemRun | null> => {
    const id = ++runId.current;
    const at = version.current;
    setRunning(true);
    pane.current?.highlight(null, 'error');
    try {
      const run = await python.runProblem({ [MAIN]: codeRef.current }, MAIN, {
        fn: p.function,
        cases: tests.map((t) => t.args),
        expects: tests.map((t) => t.expect),
        trace: args,
        forbid: p.forbid ?? [],
      });
      if (id !== runId.current) return null; // ■ Dừng, a newer run, or the screen closed meanwhile
      if (version.current === at) {
        setTraceStale(false);
        if (tests.length > 0) setStale(false);
      }
      setRuns((n) => n + 1);
      setShown(run.trace === undefined ? null : { args, test: testFor(args), trace: run.trace });
      const line = run.error?.line ?? run.trace?.error?.line ?? null;
      if (line !== null) pane.current?.highlight(line, 'error');
      return run;
    } catch {
      return null; // ■ Dừng, or Python restarted
    } finally {
      if (id === runId.current) setRunning(false);
    }
  };

  const tryExamples = async () => {
    const run = await go(examples, traceArgs);
    if (run !== null) setGraded({ kind: 'try', tests: examples, run });
  };

  const submit = async () => {
    const run = await go(p.tests, traceArgs);
    if (run === null) return;
    setGraded({ kind: 'submit', tests: p.tests, run });
    const passed =
      run.error === undefined &&
      run.missing !== true &&
      run.forbidden.length === 0 &&
      run.cases.length === p.tests.length &&
      run.cases.every((c) => c.ok === true);
    uiSound(passed ? 'ok' : 'oops');
    if (!passed || lesson === undefined) return;
    update((s) => {
      const nowDone = [...new Set([...(s.exercisesDone ?? []), p.id])];
      const kinds = lesson.steps.map((st) => st.kind).filter((k) => k !== 'playtest');
      return {
        exercisesDone: nowDone,
        doneSteps: requiredDone(all, nowDone)
          ? [...new Set([...s.doneSteps, ...kinds])]
          : s.doneSteps,
      };
    });
  };

  const replay = (args: unknown[]) => {
    setTraceArgs(args);
    void go([], args);
  };

  const stop = () => {
    runId.current++;
    python.stop();
    setRunning(false);
    void python.warmUp().catch(() => undefined);
  };

  const index = all.findIndex((x) => x.id === p.id);
  const next = all.find(
    (x, i) => i > index && (isCoach || isProblemOpen(all, done, i)) && !done.includes(x.id),
  );
  const failedAt = graded?.run.cases.findIndex((c) => c.ok !== true) ?? -1;
  const failed = failedAt >= 0 ? graded?.tests[failedAt] : undefined;
  const passedAll =
    graded?.kind === 'submit' &&
    graded.run.error === undefined &&
    graded.run.missing !== true &&
    graded.run.forbidden.length === 0 &&
    failed === undefined;
  /** Calls the replay can show: the examples, and a hidden test once the child has failed it. */
  const traced = testFor(traceArgs);
  const choices = [
    ...examples,
    ...[failed, traced].filter(
      (t, i, list): t is ProblemTest =>
        t !== undefined && t.shown !== true && list.indexOf(t) === i,
    ),
  ];

  return (
    <div className="flex h-dvh flex-col overflow-hidden" data-testid="problem-screen">
      <TopBar
        title={lesson === undefined ? p.title : `Bài ${String(lesson.order)} · ${lesson.title}`}
        back={`/l/${lessonId}`}
      />
      <ProblemBar lessonId={lessonId} all={all} current={p} done={done} isCoach={isCoach} />
      <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 p-3">
        <section className="flex min-h-0 min-w-0 flex-col gap-2">
          <div
            className="flex max-h-[42%] shrink-0 flex-col gap-1 overflow-y-auto rounded-[12px] border-2 border-ink bg-paper p-3"
            data-testid="statement"
          >
            <h2 className="font-display text-lg text-brand-deep">
              {index + 1}. {p.title}{' '}
              <span className="text-sun-deep" title={`Độ khó ${String(p.level)}/3`}>
                {'★'.repeat(p.level)}
              </span>
              {isChallenge(p) && <span className="ml-2 text-sm">🏆 Thử thách</span>}
            </h2>
            <p className="text-[16px] leading-snug whitespace-pre-line">{p.statement}</p>
            <ul className="flex flex-col gap-0.5 font-code text-[15px]" data-testid="examples">
              {examples.map((t, i) => (
                <li key={JSON.stringify(t.args)}>
                  Ví dụ {i + 1}: {callText(p.function, t.args)} →{' '}
                  <b>{formatVal(asVal(t.expect))}</b>
                </li>
              ))}
            </ul>
            {p.forbid !== undefined && (
              <p className="text-sm text-ink-soft">🚫 Bài này không dùng: {p.forbid.join(', ')}</p>
            )}
            {(p.hints ?? []).slice(0, hints).map((h, i) => (
              <p
                key={h}
                className="rounded-[8px] bg-sun/40 px-2 py-1 text-[15px]"
                data-testid="hint"
              >
                💡 {i + 1}. {h}
              </p>
            ))}
            {hints < (p.hints?.length ?? 0) && (
              <button
                type="button"
                className="min-h-9 self-start rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-bold"
                onClick={() => {
                  setHints((n) => n + 1);
                }}
                data-testid="hint-more"
              >
                💡 Gợi ý{hints === 0 ? '' : ' tiếp'} ({hints}/{p.hints?.length ?? 0})
              </button>
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-hidden rounded-[12px] border-2 border-ink">
            <PythonPane
              ref={pane}
              initial={code}
              onChange={saveCode}
              onCursorLine={() => undefined}
            />
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <div className="flex min-w-40 flex-1">
              <RunButton
                running={running}
                onRun={() => void tryExamples()}
                onStop={stop}
                label="▶ Chạy thử"
              />
            </div>
            <Button
              tone="brand"
              className="text-xl"
              onClick={() => void submit()}
              disabled={running || status !== 'ready'}
              data-testid="submit"
            >
              ✓ Nộp
            </Button>
            <TestDots tests={p.tests} graded={graded} stale={stale} />
          </div>
        </section>

        <section
          className="flex min-h-0 min-w-0 flex-col gap-2 rounded-[var(--radius-card)] border-2 border-ink bg-paper p-3"
          data-testid="trace-panel"
        >
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg">👀 Xem code chạy</h2>
            {choices.length > 0 && (
              <select
                className="min-h-9 max-w-full rounded-[8px] border-2 border-ink bg-white px-2 font-code text-sm"
                value={JSON.stringify(traceArgs)}
                onChange={(e) => {
                  replay(JSON.parse(e.target.value) as unknown[]);
                }}
                disabled={running}
                aria-label="Chạy với bộ dữ liệu"
                data-testid="trace-pick"
              >
                {choices.map((t) => (
                  <option key={JSON.stringify(t.args)} value={JSON.stringify(t.args)}>
                    {t.shown === true ? '' : '❗ '}
                    {callText(p.function, t.args)}
                  </option>
                ))}
              </select>
            )}
            {traceStale && shown !== null && (
              <span className="text-sm text-ink-soft" data-testid="trace-stale">
                Code đã đổi: bấm Chạy thử lại nhé.
              </span>
            )}
          </div>
          <Verdict
            p={p}
            graded={graded}
            failed={failed}
            passedAll={passedAll}
            next={next}
            lessonId={lessonId}
            onReplay={replay}
            running={running}
          />
          {shown === null ? (
            <p
              className="m-auto max-w-sm text-center text-lg text-ink-soft"
              data-testid="trace-empty"
            >
              Bấm <b>▶ Chạy thử</b> để xem hàm của em chạy từng bước với{' '}
              {callText(p.function, traceArgs)}.
            </p>
          ) : (
            <>
              <p className="font-code text-[15px]" data-testid="trace-call">
                {callText(p.function, shown.args)}
                {shown.test !== undefined && <> → cần {formatVal(asVal(shown.test.expect))}</>}
              </p>
              {shown.trace.error !== undefined && (
                <p
                  className="rounded-[8px] border-2 border-oops bg-oops-soft px-3 py-2"
                  data-testid="run-error"
                >
                  ⚠️ {shown.trace.error.messageVi}
                </p>
              )}
              {shown.trace.stopped && (
                <p
                  className="rounded-[8px] border-2 border-oops bg-oops-soft px-3 py-2"
                  data-testid="run-error"
                >
                  ⏹ Code chạy mãi không dừng: có vòng lặp nào không bao giờ hết?
                </p>
              )}
              <TraceView
                cells={p.view === 'cells'}
                key={runs}
                steps={shown.trace.steps}
                truncated={shown.trace.truncated}
                ret={shown.trace.got}
                expect={shown.test === undefined ? undefined : asVal(shown.test.expect)}
                hasExpect={shown.test !== undefined}
                onLine={onLine}
              />
            </>
          )}
        </section>
      </main>
    </div>
  );
}

/** One dot per test: examples first ("VD"), hidden tests "?" until ✓ Nộp. */
function TestDots({
  tests,
  graded,
  stale,
}: {
  tests: readonly ProblemTest[];
  graded: Graded | null;
  stale: boolean;
}) {
  return (
    <ol className={`flex flex-wrap gap-1 ${stale ? 'opacity-50' : ''}`} data-testid="test-dots">
      {tests.map((t, i) => {
        const at = graded?.tests.indexOf(t) ?? -1;
        const c = at >= 0 ? graded?.run.cases[at] : undefined;
        const state = c === undefined ? 'unknown' : c.ok === true ? 'ok' : 'fail';
        return (
          <li
            key={JSON.stringify(t.args)}
            className={`grid size-9 place-items-center rounded-full border-2 font-display text-sm font-extrabold ${state === 'ok' ? 'border-go bg-go text-white' : state === 'fail' ? 'border-oops bg-oops text-white' : 'border-ink/30 bg-white text-ink-soft'}`}
            title={t.shown === true ? `Ví dụ: ${JSON.stringify(t.args)}` : 'Bộ ẩn'}
            data-testid={`test-dot-${String(i)}`}
            data-state={state}
          >
            {state === 'ok' ? '✓' : state === 'fail' ? '✗' : t.shown === true ? 'VD' : '?'}
          </li>
        );
      })}
    </ol>
  );
}

/** What the last run means, in words: all right, which test failed, or what stops the code from running. */
function Verdict({
  p,
  graded,
  failed,
  passedAll,
  next,
  lessonId,
  onReplay,
  running,
}: {
  running: boolean;
  p: Problem;
  graded: Graded | null;
  failed: ProblemTest | undefined;
  passedAll: boolean;
  next: Problem | undefined;
  lessonId: string;
  onReplay: (args: unknown[]) => void;
}) {
  if (graded === null) return null;
  const { run } = graded;
  const box = 'rounded-[8px] border-2 px-3 py-2 text-[16px]';
  if (run.error !== undefined)
    return (
      <p className={`${box} border-oops bg-oops-soft`} data-testid="verdict" data-verdict="error">
        ⚠️ {run.error.messageVi}
      </p>
    );
  if (run.missing === true)
    return (
      <p className={`${box} border-oops bg-oops-soft`} data-testid="verdict" data-verdict="missing">
        ⚠️ Chưa thấy hàm <b className="font-code">{p.function}(…)</b>. Em kiểm tra lại tên hàm nhé.
      </p>
    );
  if (run.forbidden.length > 0)
    return (
      <p
        className={`${box} border-sun-deep bg-sun/30`}
        data-testid="verdict"
        data-verdict="forbidden"
      >
        🚫 Thử không dùng <b className="font-code">{run.forbidden.join(', ')}</b> nhé.{' '}
        {run.forbidden.map((n) => INSTEAD[n] ?? '').join(' ')}
      </p>
    );
  if (passedAll)
    return (
      <div
        className={`${box} flex flex-wrap items-center gap-3 border-go bg-go/15`}
        data-testid="verdict"
        data-verdict="pass"
      >
        <span>🎉 Đúng hết {graded.tests.length} bộ dữ liệu!</span>
        {next !== undefined ? (
          <Link to={`/l/${lessonId}/code?ex=${next.id}`} data-testid="next-problem">
            <Button tone="go">Bài tiếp →</Button>
          </Link>
        ) : (
          <Link to={`/l/${lessonId}`} data-testid="back-to-lesson">
            <Button tone="go">Về bài học →</Button>
          </Link>
        )}
      </div>
    );
  if (failed !== undefined) {
    const c = run.cases[graded.tests.indexOf(failed)];
    const got =
      c?.stopped === true
        ? 'chạy mãi không dừng'
        : c?.error !== undefined
          ? `báo lỗi: ${c.error.messageVi}`
          : `trả về ${formatVal(c?.got)}`;
    return (
      <div
        className={`${box} flex flex-col gap-1 border-oops bg-oops-soft`}
        data-testid="verdict"
        data-verdict="fail"
      >
        <span>
          {failed.shown === true ? '✗ Ví dụ' : '✗ Một bộ ẩn'}:{' '}
          <b className="font-code">{callText(p.function, failed.args)}</b> cần{' '}
          <b className="font-code">{formatVal(asVal(failed.expect))}</b>, hàm của em {got}.
        </span>
        <Button
          className="self-start text-base"
          onClick={() => {
            onReplay(failed.args);
          }}
          disabled={running}
          data-testid="replay-failed"
        >
          👀 Xem code chạy với bộ này
        </Button>
      </div>
    );
  }
  return (
    <p className={`${box} border-go bg-go/15`} data-testid="verdict" data-verdict="examples-ok">
      ✓ Đúng {graded.tests.length} ví dụ. Bấm <b>✓ Nộp</b> để thử cả các bộ ẩn.
    </p>
  );
}
