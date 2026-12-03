import type { PointerEvent } from 'react';

const ARROWS = [
  ['left', '⬅️', 'Sang trái'],
  ['up', '⬆️', 'Lên trên'],
  ['down', '⬇️', 'Xuống dưới'],
  ['right', '➡️', 'Sang phải'],
] as const;

/**
 * ⬅️ ⬆️ ⬇️ ➡️ for a game on a screen with no keyboard (iPad): a finger held on a button is that arrow held, until it
 * lifts, wherever it lifts (pointer capture). One component for every game screen (AGENTS.md §9.11).
 */
export function ArrowPad({
  press,
}: {
  press: (key: string, down: boolean, by: string, repeat: boolean) => void;
}) {
  const down = (key: string) => (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    press(key, true, `pad-${key}`, false);
  };
  const up = (key: string) => () => {
    press(key, false, `pad-${key}`, false);
  };
  return (
    <div className="flex shrink-0 justify-center gap-2 select-none" data-testid="arrow-pad">
      {ARROWS.map(([key, icon, label]) => (
        <button
          key={key}
          type="button"
          aria-label={label}
          className="min-h-12 min-w-16 touch-none rounded-[12px] border-2 border-ink bg-paper text-2xl active:bg-sun"
          onPointerDown={down(key)}
          onPointerUp={up(key)}
          onPointerCancel={up(key)}
          onLostPointerCapture={up(key)}
          onContextMenu={(e) => {
            e.preventDefault();
          }}
          data-testid={`pad-${key}`}
        >
          {icon}
        </button>
      ))}
    </div>
  );
}
