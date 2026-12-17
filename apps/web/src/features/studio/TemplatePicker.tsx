import type { StageSize } from '@pyquest/runtime';
import { useEffect, useRef } from 'react';
import { python } from '../../runtime/client';
import { drawEvent, preloadSprites, resetStage } from '../../stage/render';
import { DraftTag } from '../../ui/DraftTag';
import { MAIN } from './drawings';

const THUMB = 160;

/** A small picture of a template, drawn by running its code once. */
function Thumb({ code, stage }: { code: string; stage: StageSize }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    void Promise.all([python.run({ [MAIN]: code }, MAIN, { stage }), preloadSprites()])
      .then(([r]) => {
        const c = canvas.current?.getContext('2d');
        if (!live || c === undefined || c === null) return;
        resetStage(c, stage);
        for (const e of r.events) drawEvent(c, e, stage);
        canvas.current?.setAttribute('data-drawn', 'true');
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [code, stage]);
  return (
    <canvas
      ref={canvas}
      width={THUMB}
      height={THUMB}
      className="aspect-square w-full rounded-[8px] border-2 border-ink/30 bg-white"
      aria-hidden
      data-testid="template-thumb"
    />
  );
}

/** A card to pick: 📐 a template, 🗺️ a starter or 🪜 a guide (its whole picture, and the way of thinking it teaches). */
export type PickCard = {
  id: string;
  title: string;
  level: 1 | 2 | 3;
  code: string;
  idea?: string;
  draft?: boolean;
};

/** The picture cards (picture, name, ⭐ how hard). Picking one starts a new drawing. */
export function TemplatePicker<T extends PickCard>({
  templates,
  stage,
  intro,
  thumb = (code) => code,
  onPick,
  disabled,
  testPrefix = 'template',
}: {
  templates: readonly T[];
  stage: StageSize;
  /** One line above the cards. */
  intro: string;
  /** The code the small picture runs (a game's first frame needs draw() called). */
  thumb?: (code: string) => string;
  onPick: (t: T) => void;
  disabled: boolean;
  /** data-testid of a card: `<prefix>-<id>`. */
  testPrefix?: string;
}) {
  return (
    <section className="flex flex-col gap-3" data-testid="template-picker">
      <p className="text-lg text-ink-soft">{intro}</p>
      <ul className="grid grid-cols-6 gap-3 max-[1100px]:grid-cols-4">
        {templates.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              className="flex w-full flex-col gap-2 h-full rounded-[12px] border-2 border-ink bg-white p-2 text-left hover:bg-brand-soft disabled:opacity-50"
              onClick={() => {
                onPick(t);
              }}
              disabled={disabled}
              data-testid={`${testPrefix}-${t.id}`}
            >
              <Thumb code={thumb(t.code)} stage={stage} />
              <span className="font-display text-base leading-tight font-extrabold">{t.title}</span>
              <span aria-label={`Độ khó ${String(t.level)} trên 3`}>{'⭐'.repeat(t.level)}</span>
              {t.draft === true && <DraftTag />}
              {t.idea !== undefined && (
                <span className="text-sm leading-snug text-ink-soft">{t.idea}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
