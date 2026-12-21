import { TraceQuizPropsSchema, type OpenLesson } from '@pyquest/content-schema';
import type { TraceStep } from '@pyquest/runtime';
import { useState } from 'react';
import { CodeLines } from '../../problem/CodeLines';
import { TraceView } from '../../problem/TraceView';
import { callText } from '../../problem/values';

/**
 * 🎞️ The sample solution of one of the lesson's problems, replayed up to a step written down when the lesson was
 * authored (no Python needed); the slide's quiz then asks what comes next (ADR 0019).
 */
export function TraceQuiz({
  lesson,
  props,
  big,
  solved,
}: {
  lesson: OpenLesson;
  props: Record<string, unknown> | undefined;
  big: boolean;
  /** The quiz is answered right: the replay may go on to the end. */
  solved: boolean;
}) {
  const [line, setLine] = useState<number | null>(null);
  const parsed = TraceQuizPropsSchema.safeParse(props);
  const problem = parsed.success
    ? lesson.problems?.find((p) => p.id === parsed.data.problem)
    : undefined;
  if (!parsed.success || problem === undefined)
    return <p className="m-auto text-ink-soft">Chưa có hình cho màn này.</p>;
  return (
    <div className="flex min-h-0 w-full flex-col gap-3" data-testid="trace-quiz">
      <p className="font-code text-lg">{callText(problem.function, parsed.data.args)}</p>
      <CodeLines code={problem.solution} line={line} />
      <TraceView
        cells={problem.view === 'cells'}
        steps={parsed.data.steps as TraceStep[]}
        {...(solved ? {} : { stopAt: parsed.data.stopAt })}
        onLine={setLine}
        big={big}
      />
    </div>
  );
}
