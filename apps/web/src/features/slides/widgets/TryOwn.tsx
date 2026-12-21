import type { OpenLesson } from '@pyquest/content-schema';
import type { ProblemTrace, Val } from '@pyquest/runtime';
import { useEffect, useState } from 'react';
import { python, usePyStatus } from '../../../runtime/client';
import type { LessonState } from '../../../storage/store';
import { Button } from '../../../ui/Button';
import { CodeLines } from '../../problem/CodeLines';
import { codeOf } from '../../problem/ProblemScreen';
import { TraceView } from '../../problem/TraceView';
import { asVal, callText, formatVal, paramsOf, parseArg, sameVal } from '../../problem/values';

/** 🧪 Chơi thử is done after this many tries (spec 2026-12-16 §5.7). */
export const TRIES_NEEDED = 3;

/** Where a slide's tries are counted: quizAnswers holds numbers by key, this one is not a quiz. */
export const triesKey = (slideId: string) => `try:${slideId}`;

type Outcome = { args: unknown[]; guess: unknown; mine: ProblemTrace; right: Val | undefined };

/**
 * 🧪 The playtest step of a Tư Duy Code lesson: the child types their own data, guesses the answer, then watches
 * their own function run and compares with the right answer (ADR 0019).
 */
export function TryOwn({
  lesson,
  slideId,
  state,
  update,
  big,
}: {
  lesson: OpenLesson;
  slideId: string;
  state: LessonState;
  update: (patch: Partial<LessonState> | ((s: LessonState) => Partial<LessonState>)) => void;
  big: boolean;
}) {
  const problem = lesson.problems?.find((p) => p.id === lesson.playtestProblem);
  const status = usePyStatus();
  const [texts, setTexts] = useState<string[]>([]);
  const [guess, setGuess] = useState('');
  const [line, setLine] = useState<number | null>(null);
  const [out, setOut] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [runs, setRuns] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    void python.warmUp().catch(() => undefined);
  }, []);

  if (problem === undefined) return <p className="m-auto text-ink-soft">Chưa có bài để thử.</p>;
  const code = codeOf(state, problem);
  const params = paramsOf(problem.solution, problem.function);
  const tries = state.quizAnswers[triesKey(slideId)] ?? 0;

  const run = async () => {
    const args = params.map((_, i) => parseArg(texts[i] ?? ''));
    const bad = args.findIndex((a) => a === undefined);
    if (bad >= 0) {
      setMsg(`Ô ${params[bad] ?? ''}: gõ một số (ví dụ 5), True/False, "chữ" hoặc [1, 2].`);
      return;
    }
    const g = parseArg(guess);
    if (g === undefined) {
      setMsg('Em đoán trước kết quả đã: gõ vào ô "Em đoán".');
      return;
    }
    setMsg(null);
    setBusy(true);
    try {
      const mine = await python.runProblem({ 'main.py': code }, 'main.py', {
        fn: problem.function,
        cases: [],
        trace: args,
      });
      const sol = await python.runProblem({ 'main.py': problem.solution }, 'main.py', {
        fn: problem.function,
        cases: [args],
      });
      if (mine.error !== undefined || mine.missing === true || mine.trace === undefined) {
        setMsg(mine.error?.messageVi ?? `Chưa thấy hàm ${problem.function}(…) trong code của em.`);
        return;
      }
      const right = sol.cases[0];
      if (right === undefined || right.error !== undefined || right.stopped) {
        setMsg('Bộ số này không hợp với bài: em thử số khác nhé.');
        return;
      }
      setOut({ args, guess: g, mine: mine.trace, right: right.got });
      setRuns((n) => n + 1);
      const key = triesKey(slideId);
      update((s) => ({ quizAnswers: { ...s.quizAnswers, [key]: (s.quizAnswers[key] ?? 0) + 1 } }));
    } catch {
      setMsg('Python vừa khởi động lại, em bấm chạy lần nữa nhé.');
    } finally {
      setBusy(false);
    }
  };

  const mineOk = out !== null && out.mine.error === undefined && !out.mine.stopped;
  const input = 'min-h-11 w-28 rounded-[10px] border-2 border-ink bg-white px-2 font-code text-lg';

  return (
    <div className="flex min-h-0 w-full flex-col gap-3" data-testid="try-own">
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        {params.map((name, i) => (
          <label key={name} className="flex flex-col">
            <span className="font-code text-sm text-ink-soft">{name} =</span>
            <input
              value={texts[i] ?? ''}
              onChange={(e) => {
                const next = [...texts];
                next[i] = e.target.value;
                setTexts(next);
              }}
              className={input}
              data-testid={`try-arg-${name}`}
            />
          </label>
        ))}
        <label className="flex flex-col">
          <span className="text-sm text-ink-soft">Em đoán hàm trả về</span>
          <input
            value={guess}
            onChange={(e) => {
              setGuess(e.target.value);
            }}
            className={input}
            data-testid="try-guess"
          />
        </label>
        <Button tone="go" type="submit" disabled={busy || status !== 'ready'} data-testid="try-run">
          {status === 'ready' ? '▶ Chạy hàm của em' : 'Đang chuẩn bị Python…'}
        </Button>
        <span className="font-display" data-testid="try-count">
          Đã thử {Math.min(tries, TRIES_NEEDED)}/{TRIES_NEEDED}
        </span>
      </form>
      {msg !== null && (
        <p className="rounded-[8px] bg-sun/40 px-3 py-2" data-testid="try-msg">
          {msg}
        </p>
      )}
      {out !== null && (
        <>
          <p className="text-lg" data-testid="try-result">
            <span className="font-code">{callText(problem.function, out.args)}</span>: em đoán{' '}
            <b>{formatVal(asVal(out.guess))}</b> {sameVal(asVal(out.guess), out.right) ? '✓' : '✗'}{' '}
            · hàm của em{' '}
            <b>
              {out.mine.stopped
                ? 'chạy mãi không dừng'
                : out.mine.error !== undefined
                  ? `báo lỗi: ${out.mine.error.messageVi}`
                  : `trả về ${formatVal(out.mine.got)}`}
            </b>{' '}
            {mineOk && sameVal(out.mine.got, out.right) ? '✓' : '✗'} · đáp án đúng{' '}
            <b>{formatVal(out.right)}</b>
          </p>
          <CodeLines code={code} line={line} />
          <TraceView
            cells={problem.view === 'cells'}
            key={runs}
            steps={out.mine.steps}
            truncated={out.mine.truncated}
            ret={out.mine.got}
            expect={out.right}
            hasExpect={out.right !== undefined}
            onLine={setLine}
            big={big}
          />
        </>
      )}
    </div>
  );
}
