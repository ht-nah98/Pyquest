import type { StudioGuide } from '@pyquest/content-schema';
import { useState } from 'react';
import { Button } from '../../ui/Button';
import { guideLength, passed, stageOf } from './guide';

/**
 * 🪜 Vẽ từng bước, in place of 💡 Thử thách (spec 2026-12-17 §5.2): where the child is, what to look at or draw,
 * a hint on demand, and ← → to move. Every step is open: the studio does not grade.
 */
export function GuideCard({
  guide,
  place,
  score,
  onGo,
}: {
  guide: StudioGuide;
  place: number;
  /** "Giống bước này" of the last ▶ on this step; null before one. */
  score: number | null;
  onGo: (place: number) => void;
}) {
  const p = stageOf(guide, place);
  const last = guideLength(guide) - 1;
  const step = p.kind === 'step' ? guide.steps[p.index] : undefined;
  const text = p.kind === 'look' ? guide.look : p.kind === 'finale' ? guide.finale : step?.text;
  const name =
    p.kind === 'look' ? '👀 Nhìn và tách hình' : p.kind === 'finale' ? '🎨 Đổi theo ý em' : null;
  return (
    <section
      className="flex min-h-0 shrink-0 flex-col gap-2 overflow-y-auto rounded-[12px] border-2 border-ink bg-paper p-2"
      data-testid="guide-card"
    >
      <h3 className="font-display text-lg leading-tight">
        🪜 {guide.title} ·{' '}
        <span data-testid="guide-step">
          Bước {place + 1}/{last + 1}
        </span>
      </h3>
      {name !== null && <p className="font-display font-extrabold text-brand-deep">{name}</p>}
      <p className="text-[15px] leading-snug" data-testid="guide-text">
        {text}
      </p>
      {step !== undefined && <Hint key={place} hint={step.hint} />}
      {score !== null && (
        <p
          className={`rounded-[8px] px-2 py-1 text-[15px] font-bold ${passed(score) ? 'bg-go/25' : 'bg-white'}`}
          role="status"
          data-testid="guide-likeness"
        >
          Giống bước này {score}% {passed(score) ? '✓ Sang bước sau nhé!' : '· nhìn hình viền vàng'}
        </p>
      )}
      <div className="flex gap-2">
        <Button
          className="flex-1"
          onClick={() => {
            onGo(place - 1);
          }}
          disabled={place <= 0}
          data-testid="guide-prev"
        >
          ← Trước
        </Button>
        <Button
          tone="go"
          className="flex-1"
          onClick={() => {
            onGo(place + 1);
          }}
          disabled={place >= last}
          data-testid="guide-next"
        >
          Bước sau →
        </Button>
      </div>
    </section>
  );
}

/** 💡 one line of code from the model, shown only when the child asks. */
function Hint({ hint }: { hint: string }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <code
      className="rounded-[8px] bg-sun/40 px-2 py-1 font-mono text-[14px] break-all"
      data-testid="guide-hint"
    >
      💡 {hint}
    </code>
  ) : (
    <button
      type="button"
      className="min-h-11 self-start rounded-full border-2 border-ink bg-sun px-3 text-[15px] font-bold"
      onClick={() => {
        setOpen(true);
      }}
      data-testid="guide-show-hint"
    >
      💡 Gợi ý
    </button>
  );
}
