import type { BlockNode } from '@pyquest/runtime';
import { BLOCK_TYPES } from './defs';

const num = (n: number) => ({ shadow: { type: 'pq_number', fields: { NUM: n } } });
const text = (t: string) => ({ shadow: { type: 'pq_text', fields: { TEXT: t } } });

/** Defaults the toolbox puts in a fresh block, so a dragged block already runs. */
const DEFAULT_INPUTS: Record<string, Record<string, object>> = {
  pq_print: { VALUE: text('Xin chào!') },
  pq_clear: { COLOR: text('skyblue') },
  pq_draw_rect: { X: num(0), Y: num(550), W: num(400), H: num(50), COLOR: text('green') },
  pq_assign: { VALUE: num(0) },
  pq_arith: { A: num(1), B: num(1) },
  pq_draw_image: { PATH: text('images/bird.png'), X: num(100), Y: num(300) },
  pq_draw_image_frame: {
    PATH: text('images/hero-boy.png'),
    X: num(300),
    Y: num(300),
    FRAME: num(4),
    SCALE: num(2),
  },
  pq_draw_image_scale: {
    PATH: text('images/hero-knight.png'),
    X: num(300),
    Y: num(300),
    SCALE: num(3),
  },
  pq_draw_text: { TEXT: text('0'), X: num(200), Y: num(60) },
  pq_draw_text_size: { TEXT: text('0'), X: num(200), Y: num(60), SIZE: num(48) },
  pq_draw_circle: { X: num(300), Y: num(300), R: num(100), COLOR: text('orange') },
  pq_put_tile: { COL: num(5), ROW: num(3) },
  pq_fill_row: { ROW: num(8), FROM: num(0), TO: num(19) },
  pq_fill_column: { COL: num(8), FROM: num(0), TO: num(19) },
  pq_map_tile_at: { X: num(300), Y: num(300) },
  pq_draw_map: { ROWS: { block: { type: 'pq_var_get', fields: { NAME: 'ban_do' } } } },
  pq_map_tile: {
    ROWS: { block: { type: 'pq_var_get', fields: { NAME: 'ban_do' } } },
    X: num(300),
    Y: num(300),
  },
  pq_draw_ellipse: { X: num(300), Y: num(300), W: num(160), H: num(100), COLOR: text('pink') },
  pq_draw_arc: {
    X: num(300),
    Y: num(300),
    R: num(60),
    START: num(0),
    END: num(180),
    COLOR: text('black'),
  },
  pq_draw_line: { X1: num(100), Y1: num(100), X2: num(500), Y2: num(500), COLOR: text('black') },
  pq_draw_line_width: {
    X1: num(100),
    Y1: num(100),
    X2: num(500),
    Y2: num(500),
    COLOR: text('black'),
    WIDTH: num(10),
  },
  pq_draw_triangle: {
    X1: num(150),
    Y1: num(450),
    X2: num(300),
    Y2: num(150),
    X3: num(450),
    Y3: num(450),
    COLOR: text('purple'),
  },
  pq_abs: { A: num(-5) },
  pq_str: { A: num(0) },
  pq_index_set: { INDEX: num(0), VALUE: num(0) },
  pq_aug: { VALUE: num(1) },
  pq_for: { COUNT: num(3) },
  pq_for_range: { FROM: num(0), TO: num(5) },
  pq_compare: { A: num(0), B: num(0) },
  pq_random: { A: num(1), B: num(10) },
  pq_list: { ITEM0: num(40), ITEM1: num(160), ITEM2: num(280) },
  pq_append: { VALUE: num(0) },
  pq_index: { INDEX: num(0) },
  // The list's own first default, so it is there to be taken out.
  pq_remove: { VALUE: num(40) },
  pq_dict: { ITEM0: num(300), ITEM1: num(300), ITEM2: num(5) },
  pq_key_set: { VALUE: num(0) },
  pq_key_aug: { INDEX: text('x'), VALUE: num(1) },
};

/** Blocks whose shape is set by extraState in the toolbox. */
const DEFAULT_EXTRA: Record<string, ToolboxEntry['extraState']> = {
  pq_if_chain: { elifs: 1, else: true },
  pq_list: { items: 3 },
  pq_dict: { items: 3 },
};

export type ToolboxEntry = {
  kind: 'block';
  type: string;
  inputs?: Record<string, object>;
  extraState?:
    { name: string; params: string[] } | { elifs: number; else: boolean } | { items: number };
};
export type ToolboxCategory = {
  kind: 'category';
  name: string;
  colour: string;
  contents: ToolboxEntry[];
};
export type Toolbox =
  | { kind: 'flyoutToolbox'; contents: ToolboxEntry[] }
  | { kind: 'categoryToolbox'; contents: ToolboxCategory[] };

/** Category of each block, in the order the categories appear. Colours match defs.ts families. */
const CATEGORIES: { name: string; colour: string; types: string[] }[] = [
  { name: 'Thư viện', colour: '20', types: ['pq_import'] },
  {
    name: 'Vẽ',
    colour: '210',
    types: [
      'pq_clear',
      'pq_draw_rect',
      'pq_draw_image',
      'pq_draw_image_scale',
      'pq_draw_image_frame',
      'pq_draw_text',
      'pq_draw_text_size',
      'pq_draw_circle',
      'pq_draw_ellipse',
      'pq_draw_arc',
      'pq_draw_map',
      'pq_draw_line',
      'pq_draw_line_width',
      'pq_draw_triangle',
      'pq_print',
    ],
  },
  { name: 'Biến', colour: '330', types: ['pq_assign', 'pq_aug', 'pq_var_get', 'pq_global'] },
  { name: 'Lặp', colour: '30', types: ['pq_for', 'pq_for_range', 'pq_for_each', 'pq_while'] },
  {
    name: 'Danh sách',
    colour: '200',
    types: ['pq_list', 'pq_append', 'pq_remove', 'pq_len', 'pq_index', 'pq_index_set'],
  },
  {
    name: 'Hộp có tên',
    colour: '110',
    types: ['pq_dict', 'pq_key_get', 'pq_key_set', 'pq_key_aug'],
  },
  {
    name: 'Điều kiện',
    colour: '260',
    types: [
      'pq_if',
      'pq_if_else',
      'pq_if_chain',
      'pq_compare',
      'pq_logic',
      'pq_not',
      'pq_bool',
      'pq_key_pressed',
      'pq_key_held',
      'pq_mouse_x',
      'pq_mouse_y',
      'pq_clicked',
      'pq_map_tile',
    ],
  },
  {
    name: 'Bản đồ',
    colour: '160',
    types: [
      'pq_fill_map',
      'pq_put_tile',
      'pq_fill_row',
      'pq_fill_column',
      'pq_draw_built_map',
      'pq_map_tile_at',
    ],
  },
  { name: 'Lệnh tự đặt', colour: '290', types: ['pq_def', 'pq_return'] },
  { name: 'Âm thanh', colour: '345', types: ['pq_play_sound', 'pq_play_music', 'pq_stop_music'] },
  {
    name: 'Số và chữ',
    colour: '160',
    types: ['pq_number', 'pq_text', 'pq_str', 'pq_arith', 'pq_abs', 'pq_random'],
  },
];

function entry(type: string): ToolboxEntry {
  const known: readonly string[] = BLOCK_TYPES;
  if (!known.includes(type)) throw new Error(`unknown block "${type}" in toolbox`);
  const out: ToolboxEntry = { kind: 'block', type };
  const inputs = DEFAULT_INPUTS[type];
  if (inputs !== undefined) out.inputs = inputs;
  const extra = DEFAULT_EXTRA[type];
  if (extra !== undefined) out.extraState = extra;
  return out;
}

/** True when a def's body has a return with a value somewhere inside (a bare return gives nothing). */
function gives(def: BlockNode): boolean {
  const walk = (nodes: readonly BlockNode[]): boolean =>
    nodes.some(
      (n) =>
        (n.type === 'pq_return' && n.inputs?.['VALUE'] !== undefined) ||
        Object.values(n.statements ?? {}).some(walk),
    );
  return walk(def.statements?.['BODY'] ?? []);
}

/** One call block for every def in the code (top level and nested), so the child can use what they made. */
export function callBlocksFor(statements: readonly BlockNode[]): ToolboxEntry[] {
  const out: ToolboxEntry[] = [];
  const seen = new Set<string>();
  const walk = (nodes: readonly BlockNode[]) => {
    for (const n of nodes) {
      const name = n.fields?.['NAME'];
      if (n.type === 'pq_def' && typeof name === 'string' && !seen.has(name)) {
        seen.add(name);
        const raw = n.fields?.['PARAMS'];
        const params =
          typeof raw === 'string' && raw.trim() !== '' ? raw.split(',').map((p) => p.trim()) : [];
        const make = (type: string): ToolboxEntry => {
          const entry: ToolboxEntry = { kind: 'block', type, extraState: { name, params } };
          if (params.length > 0)
            entry.inputs = Object.fromEntries(params.map((_, i) => [`ARG${String(i)}`, num(0)]));
          return entry;
        };
        out.push(make('pq_call'));
        // A def with return also gives a value block, to use inside if, =, …
        if (gives(n)) out.push(make('pq_call_expr'));
      }
      for (const list of Object.values(n.statements ?? {})) walk(list);
    }
  };
  walk(statements);
  return out;
}

/** The toolbox for a lesson: exactly the blocks it allows, plus a call block for each of the child's defs. */
export function toolboxFor(ids: readonly string[], calls: readonly ToolboxEntry[] = []): Toolbox {
  // Always categories: an always-open flyout is as wide as its widest block, and draw_rect is wide
  // enough to cover the whole workspace (no room left to drop a block).
  const contents: ToolboxCategory[] = [];
  for (const cat of CATEGORIES) {
    const inCat = cat.types.filter((t) => ids.includes(t)).map(entry);
    if (cat.name === 'Lệnh tự đặt') inCat.push(...calls);
    if (inCat.length > 0)
      contents.push({ kind: 'category', name: cat.name, colour: cat.colour, contents: inCat });
  }
  const placed = new Set(CATEGORIES.flatMap((c) => c.types));
  const rest = ids.filter((t) => !placed.has(t)).map(entry);
  if (rest.length > 0)
    contents.push({ kind: 'category', name: 'Khác', colour: '60', contents: rest });
  return { kind: 'categoryToolbox', contents };
}
