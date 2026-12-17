/**
 * 🧰 Cách dùng (spec 2026-12-17 §5.4): the call in a 🪜 hint, split into its values, so each value can be told
 * apart and explained ("300 → x: tâm cách mép trái 300").
 */
export type Call = { name: string; args: string[] };

/** The first `name(...)` call in a line of code, its values as written; null when there is none. */
export function parseCall(line: string, known: (name: string) => boolean): Call | null {
  const re = /([A-Za-z_][A-Za-z0-9_]*)\s*\(/g;
  for (let m = re.exec(line); m !== null; m = re.exec(line)) {
    const name = m[1] ?? '';
    if (!known(name)) continue;
    const args = splitArgs(line, m.index + m[0].length);
    if (args !== null) return { name, args };
  }
  return null;
}

/** The values from just after "(" to its ")", split at the commas between them (not inside brackets or text). */
function splitArgs(line: string, from: number): string[] | null {
  const args: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = from;
  for (let i = from; i < line.length; i++) {
    const ch = line[i] ?? '';
    if (quote !== null) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(' || ch === '[') depth++;
    else if ((ch === ')' || ch === ']') && depth > 0) depth--;
    else if (ch === ')') {
      const last = line.slice(start, i).trim();
      if (last !== '') args.push(last);
      return args;
    } else if (ch === ',' && depth === 0) {
      args.push(line.slice(start, i).trim());
      start = i + 1;
    }
  }
  return null;
}

/** The shape a drawing command makes (DrawEvent `t`), to find it on the stage. */
export const SHAPE_OF: Record<string, string> = {
  draw_rect: 'rect',
  draw_circle: 'circle',
  draw_ellipse: 'ellipse',
  draw_arc: 'arc',
  draw_line: 'line',
  draw_triangle: 'polygon',
};
