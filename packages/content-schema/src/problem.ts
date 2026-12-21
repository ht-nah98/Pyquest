import { z } from 'zod';

/** How many tests of a problem the child sees as examples; the rest are hidden (spec 2026-12-16 §5.1). */
export const SHOWN_TESTS = 2;
export const MIN_TESTS = 5;

/** One test: the function is called with args and must return expect (JSON values: numbers, words, lists, True/False). */
const ProblemTestSchema = z.object({
  args: z.array(z.json()),
  expect: z.json(),
  /** An example in the statement; the child can run these with ▶ Chạy thử. */
  shown: z.boolean().optional(),
});

export type ProblemTest = z.infer<typeof ProblemTestSchema>;

/** Python names (function, forbidden commands). */
const PyName = z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/);

/**
 * A "write a function" exercise of the Tư Duy Code course (ADR 0019): no blocks; graded by calling the child's
 * function with every test; the screen replays the child's own code on one test, step by step.
 */
export const ProblemSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1).max(60),
    statement: z.string().min(1).max(280),
    /** The function the child writes, e.g. "sum_to". */
    function: PyName,
    /** main.py as the child first sees it, and the sample solution. */
    starter: z.string().min(1),
    solution: z.string().min(1),
    tests: z.array(ProblemTestSchema).min(MIN_TESTS),
    /** 1–2: needed to go on; 3: 🏆 a challenge that never blocks (HLV, 16/12/2026). */
    level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    /** How the replay draws the code running. Level 1 has only variable boxes. */
    /** boxes: every variable a box (Cấp 1). cells: lists and words as a row of numbered cells (Cấp 2). */
    view: z.enum(['boxes', 'cells']),
    /** The test replayed when the screen opens. */
    traceTest: z.int().nonnegative(),
    hints: z.array(z.string().min(1).max(160)).max(5).optional(),
    /** Commands the child may not use here, e.g. ["str"] where digits must come from % and //. */
    forbid: z.array(PyName).optional(),
    /** Written but not yet approved by the coach: only the coach sees it. */
    draft: z.boolean().optional(),
  })
  .superRefine((p, ctx) => {
    const shown = p.tests.filter((t) => t.shown === true).length;
    if (shown !== SHOWN_TESTS)
      ctx.addIssue({
        code: 'custom',
        message: `a problem shows exactly ${String(SHOWN_TESTS)} tests (has ${String(shown)})`,
        path: ['tests'],
      });
    if (p.traceTest >= p.tests.length)
      ctx.addIssue({
        code: 'custom',
        message: 'traceTest must index into tests',
        path: ['traceTest'],
      });
    const seen = new Set<string>();
    p.tests.forEach((t, i) => {
      const key = JSON.stringify(t.args);
      if (seen.has(key))
        ctx.addIssue({
          code: 'custom',
          message: 'two tests with the same args',
          path: ['tests', i],
        });
      seen.add(key);
    });
    const def = new RegExp(`^def ${p.function}\\(`, 'm');
    for (const field of ['starter', 'solution'] as const) {
      if (!def.test(p[field]))
        ctx.addIssue({
          code: 'custom',
          message: `${field} must define ${p.function}(…)`,
          path: [field],
        });
    }
  });

export type Problem = z.infer<typeof ProblemSchema>;

/**
 * Props of a 🎞️ traceQuiz slide: the lesson's problem whose sample solution is replayed with args, stopped at step
 * stopAt (the quiz then asks what comes next). steps is that replay written down when the lesson is authored
 * (npm run content:traces), so the slide needs no Python; content:check runs it again and compares.
 */
export const TraceQuizPropsSchema = z.object({
  problem: z.string().min(1),
  args: z.array(z.json()),
  stopAt: z.int().nonnegative(),
  steps: z.array(
    z.object({
      line: z.int().positive(),
      fn: z.string(),
      vars: z.record(z.string(), z.json()),
      ret: z.json().optional(),
      at: z
        .record(z.string(), z.array(z.object({ name: z.string(), index: z.int().nonnegative() })))
        .optional(),
    }),
  ),
});

export type TraceQuizProps = z.infer<typeof TraceQuizPropsSchema>;
