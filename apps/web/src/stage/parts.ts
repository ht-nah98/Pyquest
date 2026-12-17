import type { DrawEvent, StageSize } from '@pyquest/runtime';
import { catalog } from '../content/catalog';
import { drawEvent } from './render';

/**
 * 🪜 Vẽ từng bước (spec 2026-12-17): the model picture over the stage, in parts. Shapes before `from` are done and
 * faint; the rest are this step's and get a dashed gold outline. With `labels`, every shape is outlined in the colour
 * of its kind and named ("tròn", "tam giác"…) over the whole model, sky included, so the child sees which shapes
 * make the picture.
 */
export type Parts = {
  events: readonly DrawEvent[];
  from: number;
  labels: boolean;
  /** 🧰 Cách dùng is open: mark where each value of this step's first shape of this kind lies (`DrawEvent['t']`). */
  mark?: string;
  /** 🖼️ Ảnh gốc: the whole model as it is, sky included, without outlines or names. */
  original?: boolean;
};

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

const LABEL_SIZE = 20;
const LABEL_HEIGHT = 26;
const fontOf = (size: number) => `bold ${String(size)}px Nunito, sans-serif`;

/** How wide a label's pill is, in stage units. */
function labelWidth(c: CanvasRenderingContext2D, text: string, size = LABEL_SIZE): number {
  c.save();
  c.font = fontOf(size);
  const w = c.measureText(text).width + 12;
  c.restore();
  return w;
}

function label(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  size = LABEL_SIZE,
) {
  const h = size + 6;
  c.save();
  c.globalAlpha = 1;
  c.font = fontOf(size);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const w = labelWidth(c, text, size);
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  c.fill();
  c.fillStyle = 'white';
  c.fillText(text, x, y + 1);
  c.restore();
}

/** Paints the parts over what is already on the canvas (the child's picture). */
export function paintParts(c: CanvasRenderingContext2D, p: Parts, size: StageSize): void {
  if (p.original === true) {
    for (const e of p.events) drawEvent(c, e, size);
    return;
  }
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
    const marked = shapes.slice(p.from).find((e) => e.t === p.mark);
    if (marked !== undefined) markValues(c, marked);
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

const MARK = '#d6246e';

function dot(c: CanvasRenderingContext2D, x: number, y: number) {
  c.save();
  c.globalAlpha = 1;
  c.beginPath();
  c.arc(x, y, 8, 0, Math.PI * 2);
  c.fillStyle = MARK;
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = 'white';
  c.stroke();
  c.restore();
}

function arrow(c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  c.save();
  c.globalAlpha = 1;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.lineWidth = 8;
  c.strokeStyle = 'white';
  c.stroke();
  c.lineWidth = 4;
  c.strokeStyle = MARK;
  c.stroke();
  c.restore();
}

/**
 * 🧰 Cách dùng: where the values of one shape lie on the stage. The words are the ones in its 📘 signature:
 * (x, y), rộng, cao, bán kính, góc đầu / góc cuối, corners 1 2 3, ends 1 2.
 */
export function markValues(c: CanvasRenderingContext2D, e: DrawEvent): void {
  const tag = (text: string, x: number, y: number) => {
    label(c, text, x, y, MARK, 28);
  };
  switch (e.t) {
    case 'rect':
      arrow(c, e.x, e.y - 14, e.x + e.w, e.y - 14);
      arrow(c, e.x - 14, e.y, e.x - 14, e.y + e.h);
      dot(c, e.x, e.y);
      tag('(x, y)', e.x, e.y - 40);
      tag('rộng', e.x + e.w / 2, e.y - 40);
      tag('cao', e.x - 40, e.y + e.h / 2);
      return;
    case 'circle':
      arrow(c, e.x, e.y, e.x + e.r, e.y);
      dot(c, e.x, e.y);
      tag('(x, y)', e.x, e.y - 26);
      tag('bán kính', e.x + e.r / 2, e.y + 24);
      return;
    case 'ellipse':
      arrow(c, e.x - e.w / 2, e.y, e.x + e.w / 2, e.y);
      arrow(c, e.x, e.y - e.h / 2, e.x, e.y + e.h / 2);
      dot(c, e.x, e.y);
      tag('(x, y)', e.x + 40, e.y - 22);
      tag('rộng', e.x + e.w / 4, e.y + 24);
      tag('cao', e.x + 34, e.y - e.h / 4);
      return;
    case 'arc': {
      const at = (deg: number) => ({
        x: e.x + Math.cos((deg * Math.PI) / 180) * e.r,
        y: e.y + Math.sin((deg * Math.PI) / 180) * e.r,
      });
      const a = at(e.start);
      const b = at(e.end);
      dot(c, e.x, e.y);
      dot(c, a.x, a.y);
      dot(c, b.x, b.y);
      tag('(x, y)', e.x, e.y - 26);
      tag('góc đầu', a.x + 40, a.y - 22);
      tag('góc cuối', b.x - 40, b.y - 22);
      return;
    }
    case 'line':
      dot(c, e.x1, e.y1);
      dot(c, e.x2, e.y2);
      tag('1', e.x1, e.y1 - 26);
      tag('2', e.x2, e.y2 - 26);
      return;
    case 'polygon':
      e.points.forEach(([x, y], i) => {
        dot(c, x, y);
        tag(String(i + 1), x, y - 26);
      });
      return;
    default:
      return;
  }
}
