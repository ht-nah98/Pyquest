import type { Problem } from '@pyquest/content-schema';
import { Link } from 'react-router';
import { isChallenge, isProblemOpen } from './progress';

/**
 * "Bài tập 1 ★ · 2 ★★ · 3 🏆": the problems of this lesson in order. Done ones show ✓; a problem opens when the ones
 * before it are done, challenges (🏆) excepted (the coach may open any).
 */
export function ProblemBar({
  lessonId,
  all,
  current,
  done,
  isCoach,
}: {
  lessonId: string;
  all: readonly Problem[];
  current: Problem;
  done: readonly string[];
  isCoach: boolean;
}) {
  return (
    <nav
      className="flex items-center gap-2 overflow-x-auto border-b-2 border-ink/10 bg-paper px-3 py-1"
      data-testid="exercise-bar"
    >
      <span className="shrink-0 font-display text-sm font-bold">Bài tập</span>
      {all.map((p, i) => {
        const open = isCoach || isProblemOpen(all, done, i);
        const isDone = done.includes(p.id);
        const here = p.id === current.id;
        const label = `${isDone ? '✓ ' : open ? '' : '🔒 '}${String(i + 1)}${isChallenge(p) ? ' 🏆' : ''}`;
        const cls = `shrink-0 rounded-full border-2 px-3 py-0.5 text-sm ${here ? 'border-ink bg-sun font-bold' : isDone ? 'border-go bg-go/15' : 'border-ink/30 bg-white'}`;
        return open ? (
          <Link
            key={p.id}
            to={`/l/${lessonId}/code?ex=${p.id}`}
            className={cls}
            title={`${p.title} · ${'★'.repeat(p.level)}`}
            aria-current={here ? 'step' : undefined}
            data-testid={`exercise-${p.id}`}
            data-done={isDone}
          >
            {label}
            {p.draft === true && (
              <span className="ml-1 rounded-full bg-sun px-1.5 text-xs">nháp</span>
            )}
          </Link>
        ) : (
          <span
            key={p.id}
            className={`${cls} opacity-60`}
            title="Làm xong bài trước để mở"
            data-testid={`exercise-${p.id}`}
            data-done={false}
          >
            {label}
          </span>
        );
      })}
    </nav>
  );
}
