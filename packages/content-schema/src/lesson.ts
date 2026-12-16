import { z } from 'zod';
import { GoalSchema } from './goal';
import { ProblemSchema } from './problem';
import { SlideSchema } from './slide';

export const STEP_KINDS = ['understand', 'design', 'prepare', 'code', 'playtest'] as const;
export const StepKindSchema = z.enum(STEP_KINDS);
export type StepKind = z.infer<typeof StepKindSchema>;

/** Every lesson must teach the why before the code, and end with playing it (pedagogy/lesson-rhythm.md). */
export const REQUIRED_STEPS: readonly StepKind[] = ['understand', 'playtest'];

/** The keys a test run may hold: the same list as KEYS in @pyquest/runtime (importing it would pull Pyodide in). */
export const TEST_KEYS = ['left', 'right', 'up', 'down', 'space', '1', '2', '3'] as const;

const Frame = z.int().nonnegative();

/**
 * How the automatic test plays a game exercise: how many frames, on which frames the screen is tapped,
 * which keys are held from one frame up to and including another, and where it is clicked (ADR 0011).
 */
const GameTestSchema = z
  .object({
    frames: z.int().positive().max(600),
    taps: z.array(Frame),
    keys: z.array(z.object({ key: z.enum(TEST_KEYS), from: Frame, to: Frame })).optional(),
    clicks: z.array(z.object({ frame: Frame, x: z.number(), y: z.number() })).optional(),
  })
  .superRefine((t, ctx) => {
    t.keys?.forEach((k, i) => {
      if (k.from > k.to || k.to >= t.frames)
        ctx.addIssue({
          code: 'custom',
          message: `test key "${k.key}": needs from <= to < frames (${String(t.frames)})`,
          path: ['keys', i],
        });
    });
    t.clicks?.forEach((c, i) => {
      if (c.frame >= t.frames)
        ctx.addIssue({
          code: 'custom',
          message: `test click: frame must be < frames (${String(t.frames)})`,
          path: ['clicks', i],
        });
    });
  });

export type GameTest = z.infer<typeof GameTestSchema>;

const FilesSchema = z.record(z.string().min(1), z.string());

/**
 * One exercise of a lesson's code step. A lesson has several, easiest first (spec foundations-first §4).
 * input: both kinds can be dragged or typed (ADR 0008); 'typing' only adds a "try typing" hint.
 */
export const ExerciseSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1).max(60),
    task: z.string().min(1).max(280),
    input: z.enum(['blocks', 'typing']),
    starter: FilesSchema,
    main: z.string().min(1),
    toolbox: z.array(z.string().min(1)),
    mode: z.enum(['script', 'game']),
    goals: z.array(GoalSchema).min(1),
    solution: FilesSchema,
    /** Game mode: how the automatic test plays it. */
    test: GameTestSchema.optional(),
    /** Numbered "Các bước" shown in the task card: the detailed how-to of this code step. */
    walkthrough: z.array(z.string().min(1).max(200)).max(8).optional(),
    /** Written but not yet approved by the coach: only the coach sees it (AGENTS.md §6). */
    draft: z.boolean().optional(),
    /** Revealed one at a time by 💡 Gợi ý; the last one may nearly give the answer. */
    hints: z.array(z.string().min(1).max(160)).max(5).optional(),
  })
  .superRefine((code, ctx) => {
    if (!(code.main in code.starter)) {
      ctx.addIssue({
        code: 'custom',
        message: `code.main "${code.main}" is not in starter`,
        path: ['main'],
      });
    }
    if (!(code.main in code.solution)) {
      ctx.addIssue({
        code: 'custom',
        message: `code.main "${code.main}" is not in solution`,
        path: ['main'],
      });
    }
  });

const StepSchema = z.object({ kind: StepKindSchema, slides: z.array(SlideSchema).min(1) });

const OpenLessonSchema = z
  .object({
    id: z.string().min(1),
    courseId: z.string().min(1),
    order: z.int().nonnegative(),
    title: z.string().min(1).max(60),
    hidden: z.literal(false).optional(),
    /** Written but not yet approved by the coach: only the coach sees it (AGENTS.md §9.5). */
    draft: z.boolean().optional(),
    /** A review lesson (ADR 0016): always open, and the next lesson does not wait for it. */
    review: z.boolean().optional(),
    /** One line under the title on the course map. */
    summary: z.string().min(1).max(120).optional(),
    steps: z.array(StepSchema).min(1),
    exercises: z.array(ExerciseSchema).min(1).optional(),
    /** Tư Duy Code (ADR 0019): "write a function" exercises graded by tests, instead of block exercises. */
    problems: z.array(ProblemSchema).min(1).optional(),
    /** The problem the playtest step's 🧪 widget runs the child's own function of. */
    playtestProblem: z.string().min(1).optional(),
    unlocksRoadmap: z.array(z.string()),
    docsUnlocked: z.array(z.string()),
  })
  .superRefine((lesson, ctx) => {
    const kinds = lesson.steps.map((s) => s.kind);
    for (const required of REQUIRED_STEPS) {
      if (!kinds.includes(required)) {
        ctx.addIssue({
          code: 'custom',
          message: `lesson needs a "${required}" step`,
          path: ['steps'],
        });
      }
    }
    const order = kinds.map((k) => STEP_KINDS.indexOf(k));
    if (order.some((v, i) => i > 0 && v <= (order[i - 1] ?? -1))) {
      ctx.addIssue({
        code: 'custom',
        message: 'steps must follow understand → design → prepare → code → playtest, once each',
        path: ['steps'],
      });
    }
    const hasExercises = lesson.exercises !== undefined;
    const hasProblems = lesson.problems !== undefined;
    if (hasExercises && hasProblems) {
      ctx.addIssue({
        code: 'custom',
        message: 'a lesson has block exercises or problems, not both',
        path: ['problems'],
      });
    }
    if (kinds.includes('code') !== (hasExercises || hasProblems)) {
      ctx.addIssue({
        code: 'custom',
        message: 'a "code" step and its exercises go together',
        path: ['exercises'],
      });
    }
    if (
      lesson.playtestProblem !== undefined &&
      !(lesson.problems ?? []).some((p) => p.id === lesson.playtestProblem)
    ) {
      ctx.addIssue({
        code: 'custom',
        message: `playtestProblem "${lesson.playtestProblem}" is not one of the problems`,
        path: ['playtestProblem'],
      });
    }
    const exerciseIds = new Set<string>();
    for (const e of [...(lesson.exercises ?? []), ...(lesson.problems ?? [])]) {
      if (exerciseIds.has(e.id)) {
        ctx.addIssue({
          code: 'custom',
          message: `duplicate exercise id "${e.id}"`,
          path: ['exercises'],
        });
      }
      exerciseIds.add(e.id);
    }
    const seen = new Set<string>();
    for (const step of lesson.steps) {
      for (const slide of step.slides) {
        if (seen.has(slide.id)) {
          ctx.addIssue({
            code: 'custom',
            message: `duplicate slide id "${slide.id}"`,
            path: ['steps'],
          });
        }
        seen.add(slide.id);
      }
    }
  });

/** A lesson that exists on the roadmap but is not ready: children see its title, cannot open it. */
const HiddenLessonSchema = z.object({
  id: z.string().min(1),
  courseId: z.string().min(1),
  order: z.int().nonnegative(),
  title: z.string().min(1).max(60),
  hidden: z.literal(true),
});

/** What the course list, the course map and the coach's grids need of a lesson (ADR 0012). */
export const LessonHeadSchema = z.object({
  id: z.string().min(1),
  courseId: z.string().min(1),
  order: z.int().nonnegative(),
  title: z.string().min(1).max(60),
  hidden: z.boolean().optional(),
  draft: z.boolean().optional(),
  review: z.boolean().optional(),
  summary: z.string().min(1).max(120).optional(),
  unlocksRoadmap: z.array(z.string()),
  exercises: z.array(z.object({ id: z.string().min(1), title: z.string().min(1).max(60) })),
});

export type LessonHead = z.infer<typeof LessonHeadSchema>;

export const LessonSchema = z.union([HiddenLessonSchema, OpenLessonSchema]);

export type OpenLesson = z.infer<typeof OpenLessonSchema>;
export type HiddenLesson = z.infer<typeof HiddenLessonSchema>;
export type Lesson = z.infer<typeof LessonSchema>;
export type Exercise = z.infer<typeof ExerciseSchema>;

export function isOpenLesson(lesson: Lesson): lesson is OpenLesson {
  return lesson.hidden !== true;
}

/** Parses a lesson; throws a ZodError whose message names the failing path. */
export function parseLesson(json: unknown): Lesson {
  const hidden = (json as { hidden?: unknown } | null)?.hidden === true;
  return hidden ? HiddenLessonSchema.parse(json) : OpenLessonSchema.parse(json);
}
