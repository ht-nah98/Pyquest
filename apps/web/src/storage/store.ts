import type { StepKind } from '@pyquest/content-schema';

export type Role = 'student' | 'coach';
export type Profile = { id: string; nickname: string; avatar: string; role: Role };

/** A child's work on one exercise of the code step. */
export type ExerciseWork = {
  files: Record<string, string>;
  workspace?: object;
  /** When the child last changed this code (ms): opening the exercise on another device does not count. */
  changedAt?: number;
};

/** The time of a change: now, and always later than the change it follows (a clock may run behind). */
export const changeTime = (before: number | undefined): number =>
  Math.max(Date.now(), (before ?? 0) + 1);

/**
 * A drawing of the 🎨 Xưởng vẽ: the row's lessonId is `studio:<id>`, its code is `files['main.py']` and
 * `workspace`. `deleted` is a tombstone, so a delete reaches the child's other devices.
 */
export type StudioMeta = {
  title: string;
  createdAt: number;
  /** When the child last changed the code or the name (ms), for the list of drawings. */
  changedAt?: number;
  deleted?: boolean;
  /** 📐 Vẽ theo mẫu: the id of the template in studio.json this drawing traces; absent: a free drawing. */
  template?: string;
  /** 🪜 Vẽ từng bước: the id of the guide in studio.json this drawing follows; absent: not a guide drawing. */
  guide?: string;
  /** 🪜 where the child is in the guide: 0 the look step, 1…n the steps, n + 1 the free last step. */
  step?: number;
};

/** Everything we keep about one child in one lesson. No personal data (AGENTS.md §3 rule 8). */
export type LessonState = {
  stepIndex: number;
  slideIndex: number;
  /** The furthest slide reached; a child may jump back to any slide up to here. */
  furthestSlide?: number;
  quizAnswers: Record<string, number>;
  /** Before exercises (04/11): the one code of the lesson. Read as the first exercise's work. */
  files: Record<string, string>;
  workspace?: object;
  /** The code of each exercise, by exercise id. */
  exercises?: Record<string, ExerciseWork>;
  /** Exercises whose goals all passed. */
  exercisesDone?: string[];
  /** The exercise open last time, so coming back opens it again. */
  exercise?: string;
  roadmapOrder?: string[];
  /** Pictures chosen in the Chuẩn bị step, by group (Bài 3). */
  picks?: Record<string, string>;
  done: boolean;
  doneSteps: StepKind[];
  /** Only on `studio:` rows (a drawing, not a lesson). */
  studio?: StudioMeta;
};

export const emptyLessonState = (): LessonState => ({
  stepIndex: 0,
  slideIndex: 0,
  quizAnswers: {},
  files: {},
  done: false,
  doneSteps: [],
});

/** The page only talks to storage through this; Supabase will be a second implementation (spec §3). */
export interface ProgressStore {
  listProfiles(): Promise<Profile[]>;
  createProfile(nickname: string, avatar: string, role: Role): Promise<Profile>;
  coachProfile(): Promise<Profile>;
  getLessonState(profileId: string, lessonId: string): Promise<LessonState | undefined>;
  saveLessonState(profileId: string, lessonId: string, state: LessonState): Promise<void>;
  allLessonStates(profileId: string): Promise<Map<string, LessonState>>;
}
