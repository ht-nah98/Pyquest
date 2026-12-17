import type { StudioGuide } from '@pyquest/content-schema';
import { useState } from 'react';
import { catalog } from '../../content/catalog';
import { Button } from '../../ui/Button';
import { guideLength, passed, stageOf } from './guide';
import { parseCall } from './tool';

export type GuideView = 'original' | 'guide';

/**
 * 🪜 Vẽ từng bước, in place of 💡 Thử thách (spec 2026-12-17 §5.2): where the child is, what to look at or draw,
 * a hint on demand, and ← → to move. Every step is open: the studio does not grade.
 */
export function GuideCard({
  guide,
  place,
  score,
  onGo,
  onTool,
  view,
  onView,
}: {
  guide: StudioGuide;
  place: number;
  /** "Giống bước này" of the last ▶ on this step; null before one. */
  score: number | null;
  onGo: (place: number) => void;
  /** 🧰 opened (with the command) or closed: the stage marks where each value lies. */
  onTool: (command: string | null) => void;
  /** 🖼️ the picture itself or 🧩 the guide over it. */
  view: GuideView;
  onView: (view: GuideView) => void;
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
      <div className="flex gap-1" role="tablist" aria-label="Xem ảnh">
        {(
          [
            ['original', '🖼️ Ảnh gốc'],
            ['guide', '🧩 Hướng dẫn'],
          ] as const
        ).map(([v, text]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            className={`min-h-11 flex-1 rounded-[10px] border-2 border-ink px-2 text-[15px] font-bold ${view === v ? 'bg-brand text-white' : 'bg-white'}`}
            onClick={() => {
              onView(v);
            }}
            data-testid={`guide-view-${v}`}
          >
            {text}
          </button>
        ))}
      </div>
      {name !== null && <p className="font-display font-extrabold text-brand-deep">{name}</p>}
      <p className="text-[15px] leading-snug" data-testid="guide-text">
        {text}
      </p>
      {step !== undefined && (
        <div className="flex flex-wrap gap-2">
          <Hint key={`h${String(place)}`} hint={step.hint} />
          <ToolHelp key={`t${String(place)}`} hint={step.hint} onTool={onTool} />
        </div>
      )}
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

/**
 * 🧰 Cách dùng: the command of this step's hint, each value next to what it stands for (📘 `params`). The stage
 * marks the same values on the shape.
 */
function ToolHelp({ hint, onTool }: { hint: string; onTool: (command: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const entries = catalog.library();
  const call = parseCall(hint, (n) => entries.some((e) => e.name === n && e.params !== undefined));
  const entry = entries.find((e) => e.name === call?.name);
  if (call === null || entry?.params === undefined) return null;
  const params = entry.params;
  const toggle = () => {
    setOpen(!open);
    onTool(open ? null : call.name);
  };
  return (
    <>
      <button
        type="button"
        className="min-h-11 self-start rounded-full border-2 border-ink bg-white px-3 text-[15px] font-bold"
        onClick={toggle}
        aria-expanded={open}
        data-testid="guide-tool"
      >
        🧰 Cách dùng
      </button>
      {open && (
        <div
          className="max-h-24 basis-full overflow-y-auto rounded-[8px] bg-white px-2 py-1"
          data-testid="guide-tool-help"
        >
          <p className="font-mono text-[14px] font-bold text-brand-deep">{entry.signature}</p>
          <ul className="text-[14px] leading-snug">
            {call.args.map((value, i) => (
              <li key={i}>
                <code className="rounded bg-sun/40 px-1 font-mono">{value}</code> →{' '}
                <b>{params[i]?.name ?? '…'}</b>: {params[i]?.vi ?? ''}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
