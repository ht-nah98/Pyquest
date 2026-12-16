// npm run content:traces — writes down the replay of every 🎞️ traceQuiz slide (ADR 0019), so the slide needs no
// Python. content:check runs the same replay and reports a slide whose steps are stale.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isOpenLesson, parseLesson } from '@pyquest/content-schema';
import { PyRunner } from '@pyquest/runtime';
import { solutionTrace } from './rules';

const COURSES = fileURLToPath(new URL('../../../content/courses', import.meta.url));

type SlideJson = { id: string; widget?: { kind: string; props?: Record<string, unknown> } };
type LessonJson = { steps: { slides: SlideJson[] }[] };

const py = await PyRunner.create();
let written = 0;
for (const dir of readdirSync(COURSES)) {
  const lessonsDir = join(COURSES, dir, 'lessons');
  for (const file of readdirSync(lessonsDir)) {
    const path = join(lessonsDir, file);
    const json = JSON.parse(readFileSync(path, 'utf8')) as LessonJson;
    const slides = json.steps
      .flatMap((s) => s.slides)
      .filter((s) => s.widget?.kind === 'traceQuiz');
    if (slides.length === 0) continue;
    const lesson = parseLesson(json);
    if (!isOpenLesson(lesson)) continue;
    for (const slide of slides) {
      const props = slide.widget?.props ?? {};
      const problem = lesson.problems?.find((p) => p.id === props['problem']);
      if (problem === undefined) throw new Error(`${file} ${slide.id}: unknown problem`);
      const trace = await solutionTrace(py, problem, props['args'] as unknown[]);
      props['steps'] = trace?.steps ?? [];
    }
    writeFileSync(path, `${JSON.stringify(json, null, 2)}\n`);
    written += 1;
  }
}
console.log(`content:traces ✓ ${String(written)} lesson file(s) written; run prettier on them`);
