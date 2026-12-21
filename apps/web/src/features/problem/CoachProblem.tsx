import type { ProblemRun } from '@pyquest/runtime';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { catalog } from '../../content/catalog';
import { python } from '../../runtime/client';
import type { LessonState } from '../../storage/store';
import { Button } from '../../ui/Button';
import { TopBar } from '../../ui/TopBar';
import { lessonsOf } from '../coach/coachApi';
import { CodeLines } from './CodeLines';
import { codeOf } from './ProblemScreen';
import { TraceView } from './TraceView';
import { asVal, callText, formatVal } from './values';

/** The coach's view of a child's Tư Duy Code problem: their code, read-only; ▶ runs every test and replays one. */
export function CoachProblem() {
  const { userId = '', lessonId = '' } = useParams();
  const [params] = useSearchParams();
  const lesson = catalog.openLesson(lessonId);
  const all = lesson?.problems ?? [];
  const p = all.find((x) => x.id === params.get('ex')) ?? all[0];
  const [state, setState] = useState<LessonState | null | undefined>(undefined);
  const [run, setRun] = useState<ProblemRun | null>(null);
  const [line, setLine] = useState<number | null>(null);

  useEffect(() => {
    void lessonsOf(userId)
      .then((rows) => {
        setState(rows.find((r) => r.lessonId === lessonId)?.state ?? null);
      })
      .catch(() => {
        setState(null);
      });
  }, [userId, lessonId]);

  if (lesson === undefined || p === undefined)
    return <TopBar title="Không có bài này" back={`/coach/s/${userId}`} />;
  const code = state === undefined || state === null ? null : codeOf(state, p);
  const done = state?.exercisesDone?.includes(p.id) === true;
  const traced = p.tests[p.traceTest];

  const go = () => {
    if (code === null) return;
    setRun(null);
    void python
      .runProblem({ 'main.py': code }, 'main.py', {
        fn: p.function,
        cases: p.tests.map((t) => t.args),
        expects: p.tests.map((t) => t.expect),
        trace: traced?.args ?? [],
        forbid: p.forbid ?? [],
      })
      .then(setRun)
      .catch(() => undefined);
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <TopBar
        title={`Bài ${String(lesson.order)} · ${p.title} ${done ? '✓' : ''}`}
        back={`/coach/s/${userId}`}
      />
      <nav className="flex gap-2 overflow-x-auto border-b-2 border-ink/10 bg-paper px-3 py-1">
        {all.map((x, i) => (
          <Link
            key={x.id}
            to={`/coach/s/${userId}/l/${lessonId}?ex=${x.id}`}
            className={`shrink-0 rounded-full border-2 px-3 py-1 text-sm ${x.id === p.id ? 'border-ink bg-sun font-bold' : 'border-ink/30 bg-white'}`}
          >
            {state?.exercisesDone?.includes(x.id) === true ? '✓ ' : ''}
            {i + 1}. {x.title}
          </Link>
        ))}
      </nav>
      <main className="grid min-h-0 flex-1 grid-cols-2 gap-2 p-2">
        <section className="flex min-h-0 flex-col gap-2">
          <p className="rounded-[10px] border-2 border-ink bg-paper p-2">{p.statement}</p>
          {state === undefined && <p>Đang tải…</p>}
          {state === null && <p>Bé chưa mở bài này.</p>}
          {code !== null && (
            <div className="min-h-0 flex-1 overflow-auto" data-testid="student-code">
              <CodeLines code={code} line={line} />
            </div>
          )}
        </section>
        <section className="flex min-h-0 flex-col gap-2 rounded-[10px] border-2 border-ink bg-paper p-2">
          <Button
            tone="go"
            className="text-xl"
            disabled={code === null}
            onClick={go}
            data-testid="coach-run"
          >
            ▶ Chạy mọi bộ test
          </Button>
          {run?.error !== undefined && (
            <p className="rounded-[8px] bg-oops-soft px-3 py-2">⚠️ {run.error.messageVi}</p>
          )}
          {run !== null && run.forbidden.length > 0 && (
            <p className="rounded-[8px] bg-sun/40 px-3 py-2">🚫 Dùng {run.forbidden.join(', ')}</p>
          )}
          {run !== null && (
            <ul className="flex flex-col gap-0.5 font-code text-sm" data-testid="coach-tests">
              {p.tests.map((t, i) => {
                const c = run.cases[i];
                return (
                  <li
                    key={JSON.stringify(t.args)}
                    className={c?.ok === true ? 'text-go' : 'text-oops'}
                  >
                    {c?.ok === true ? '✓' : '✗'} {callText(p.function, t.args)} → cần{' '}
                    {formatVal(asVal(t.expect))}
                    {c?.ok !== true &&
                      `, bé: ${c?.stopped === true ? 'không dừng' : (c?.error?.messageVi ?? formatVal(c?.got))}`}
                  </li>
                );
              })}
            </ul>
          )}
          {run?.trace !== undefined && (
            <TraceView
              cells={p.view === 'cells'}
              steps={run.trace.steps}
              truncated={run.trace.truncated}
              ret={run.trace.got}
              expect={traced === undefined ? undefined : asVal(traced.expect)}
              hasExpect={traced !== undefined}
              onLine={setLine}
            />
          )}
        </section>
      </main>
    </div>
  );
}
