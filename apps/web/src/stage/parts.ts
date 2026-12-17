import type { DrawEvent, StageSize } from '@pyquest/runtime';
import { catalog } from '../content/catalog';
import { drawEvent } from './render';

/**
 * 🪜 Vẽ từng bước (spec 2026-12-17): the model picture over the stage, in parts. Shapes before `from` are done and
 * faint; the rest are this step's and get a dashed gold outline. With `labels`, every shape is outlined in the colour
 * of its kind and named ("tròn", "tam giác"…) over the whole model, sky included, so the child sees which shapes
 * make the picture.
 */
export type Parts = { events: readonly DrawEvent[]; from: number; labels: boolean };

/** Labels only when they stay readable; a sky of stars gets outlines alone. */
export const MAX_LABELS = 32;

/** How strong done shapes are, and this step's. */
const DONE = 0.3;
const FOCUS = 0.6;

const NOT_A_SHAPE = new Set<DrawEvent['t']>(['clear', 'frame', 'say', 'sound', 'music', 'map']);

export const isShape = (e: DrawEvent): boolean => !NOT_A_SHAPE.has(e.t);

/** The child's word for a shape, as the 🧩 blocks say it. */
export function shapeLabel(e: DrawEvent): string | null {
  switch (e.t) {
    case 'rect':
      return 'chữ nhật';
    case 'circle':
      return 'tròn';
    case 'ellipse':
      return 'elip';
    case 'polygon':
      return e.points.length === 3 ? 'tam giác' : 'đa giác';
    case 'line':
      return 'nét';
    case 'arc':
      return 'cung';
    case 'text':
      return 'chữ';
    case 'sprite':
      return 'ảnh';
    default:
      return null;
  }
}

/** Where a shape's label goes: the middle of the shape. */
export function shapeCenter(e: DrawEvent): { x: number; y: number } | null {
  switch (e.t) {
    case 'rect':
      return { x: e.x + e.w / 2, y: e.y + e.h / 2 };
    case 'circle':
    case 'ellipse':
    case 'text':
      return { x: e.x, y: e.y };
    case 'arc': {
      const mid = (((e.start + e.end) / 2) * Math.PI) / 180;
      return { x: e.x + Math.cos(mid) * e.r, y: e.y + Math.sin(mid) * e.r };
    }
    case 'line':
      return { x: (e.x1 + e.x2) / 2, y: (e.y1 + e.y2) / 2 };
    case 'polygon': {
      const n = e.points.length;
      if (n === 0) return null;
      const sum = e.points.reduce((a, [x, y]) => ({ x: a.x + x, y: a.y + y }), { x: 0, y: 0 });
      return { x: sum.x / n, y: sum.y / n };
    }
    case 'sprite': {
      const a = catalog.asset(e.sprite);
      const k = e.scale ?? 1;
      return a === undefined
        ? { x: e.x, y: e.y }
        : { x: e.x + (a.width * k) / 2, y: e.y + (a.height * k) / 2 };
    }
    default:
      return null;
  }
}

/** The outline of a shape as the current path; false when it has none. */
function outlinePath(c: CanvasRenderingContext2D, e: DrawEvent): boolean {
  c.beginPath();
  switch (e.t) {
    case 'rect':
      c.rect(e.x, e.y, e.w, e.h);
      return true;
    case 'circle':
      c.arc(e.x, e.y, Math.max(0, e.r), 0, Math.PI * 2);
      return true;
    case 'ellipse':
      c.ellipse(e.x, e.y, Math.max(0, e.w) / 2, Math.max(0, e.h) / 2, 0, 0, Math.PI * 2);
      return true;
    case 'arc':
      c.arc(e.x, e.y, Math.max(0, e.r), (e.start * Math.PI) / 180, (e.end * Math.PI) / 180);
      return true;
    case 'line':
      c.moveTo(e.x1, e.y1);
      c.lineTo(e.x2, e.y2);
      return true;
    case 'polygon': {
      const [first, ...rest] = e.points;
      if (first === undefined) return false;
      c.moveTo(first[0], first[1]);
      for (const [x, y] of rest) c.lineTo(x, y);
      c.closePath();
      return true;
    }
    case 'sprite': {
      const a = catalog.asset(e.sprite);
      if (a === undefined) return false;
      const k = e.scale ?? 1;
      c.rect(e.x, e.y, a.width * k, a.height * k);
      return true;
    }
    default:
      return false;
  }
}

/** One colour per kind of shape, so the same kind looks the same everywhere in the picture. */
const KIND_COLOR: Record<string, string> = {
  'chữ nhật': '#e4572e',
  tròn: '#2e86de',
  elip: '#8e44ad',
  'tam giác': '#16a085',
  'đa giác': '#16a085',
  nét: '#d35400',
  cung: '#c0392b',
  chữ: '#34495e',
  ảnh: '#7f8c8d',
};

/** A dark line under a coloured one, so the outline shows on any colour; `dash` makes the coloured one dashed. */
function stroke(c: CanvasRenderingContext2D, color: string, dash: number[]) {
  c.save();
  c.globalAlpha = 1;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.lineWidth = 8;
  c.strokeStyle = '#1b2233';
  c.stroke();
  c.setLineDash(dash);
  c.lineWidth = 5;
  c.strokeStyle = color;
  c.stroke();
  c.restore();
}

const LABEL_FONT = 'bold 20px Nunito, sans-serif';
const LABEL_HEIGHT = 26;

/** How wide a label's pill is, in stage units. */
function labelWidth(c: CanvasRenderingContext2D, text: string): number {
  c.save();
  c.font = LABEL_FONT;
  const w = c.measureText(text).width + 12;
  c.restore();
  return w;
}

function label(c: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  c.save();
  c.globalAlpha = 1;
  c.font = LABEL_FONT;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const w = labelWidth(c, text);
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x - w / 2, y - LABEL_HEIGHT / 2, w, LABEL_HEIGHT, LABEL_HEIGHT / 2);
  c.fill();
  c.fillStyle = 'white';
  c.fillText(text, x, y + 1);
  c.restore();
}

/** Paints the parts over what is already on the canvas (the child's picture). */
export function paintParts(c: CanvasRenderingContext2D, p: Parts, size: StageSize): void {
  const shapes = p.events.filter(isShape);
  if (p.labels) {
    // The look step shows the whole model, its sky too: the child looks before drawing.
    for (const e of p.events) drawEvent(c, e, size);
  } else {
    shapes.forEach((e, i) => {
      c.globalAlpha = i < p.from ? DONE : FOCUS;
      drawEvent(c, e, size);
    });
    c.globalAlpha = 1;
  }
  if (!p.labels) {
    shapes.forEach((e, i) => {
      if (i >= p.from && outlinePath(c, e)) stroke(c, '#ffd23f', [14, 8]);
    });
    return;
  }
  const colorOf = (e: DrawEvent) => KIND_COLOR[shapeLabel(e) ?? ''] ?? '#1b2233';
  for (const e of shapes) if (outlinePath(c, e)) stroke(c, colorOf(e), []);
  if (shapes.length > MAX_LABELS) return;
  // Labels last, above every outline. Two pills that would overlap hide each other, so the first one stays.
  const placed: { x: number; y: number; w: number }[] = [];
  for (const e of shapes) {
    const at = shapeCenter(e);
    const text = shapeLabel(e) ?? '';
    if (at === null) continue;
    const w = labelWidth(c, text);
    const hits = placed.some(
      (q) => Math.abs(q.x - at.x) < (q.w + w) / 2 + 2 && Math.abs(q.y - at.y) < LABEL_HEIGHT + 2,
    );
    if (hits) continue;
    placed.push({ ...at, w });
    label(c, text, at.x, at.y, colorOf(e));
  }
}
