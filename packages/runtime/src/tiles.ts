/**
 * The letters of draw_map (ADR 0017), in the order the blocks list them: ground first, then what stands on it.
 * One list for Python's blocks converter and the blocks' dropdown.
 */
export const MAP_TILES = [
  'C',
  'D',
  'N',
  'G',
  'R',
  'T',
  'X',
  'H',
  'B',
  'S',
  'L',
  'P',
  'U',
  'F',
  'K',
  'Y',
  'O',
] as const;

export type MapTile = (typeof MAP_TILES)[number];
