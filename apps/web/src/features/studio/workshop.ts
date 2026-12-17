import type {
  Maps,
  Studio,
  StudioChallenge,
  StudioGuide,
  StudioPictureGroup,
  StudioTemplate,
} from '@pyquest/content-schema';
import type { StageSize } from '@pyquest/runtime';
import { catalog } from '../../content/catalog';
import { MAP_SHELF, STUDIO_SHELF, type Shelf } from './drawings';

/**
 * One place where children make things with code: 🎨 Xưởng vẽ (drawings) or 🗺️ Bản đồ phiêu lưu (maps,
 * spec 2026-12-03 §5.3). The list and the editor are the same components; this says what differs.
 */
export type Workshop = {
  kind: 'studio' | 'maps';
  /** Top bar title. */
  title: string;
  base: '/studio' | '/maps';
  shelf: Shelf;
  stage: StageSize;
  toolbox: string[];
  challenges: StudioChallenge[];
  pictureGroups: StudioPictureGroup[];
  /** ✏️ the code of a free new drawing; null: every new one starts from a starter. */
  freeStarter: string | null;
  /** 📐 templates shown faintly to trace over. */
  traces: readonly StudioTemplate[];
  /** 🪜 step-by-step pictures (spec 2026-12-17). */
  guides: readonly StudioGuide[];
  /** Programs copied into a new piece of work (🗺️ map starters). */
  starters: readonly StudioTemplate[];
  /** Children see it; false only for maps the coach has not opened yet. */
  open: boolean;
  /** 📖 where the lesson that teaches this workshop's blocks is, if there is one. */
  guide?: string;
};

export function studioWorkshop(studio: Studio): Workshop {
  return {
    kind: 'studio',
    title: '🎨 Xưởng vẽ',
    base: '/studio',
    shelf: STUDIO_SHELF,
    stage: studio.stage,
    toolbox: studio.toolbox,
    challenges: studio.challenges,
    pictureGroups: studio.pictureGroups,
    freeStarter: studio.starter,
    traces: studio.templates,
    guides: studio.guides,
    starters: [],
    open: true,
  };
}

export function mapsWorkshop(maps: Maps): Workshop {
  return {
    kind: 'maps',
    title: '🗺️ Bản đồ phiêu lưu',
    base: '/maps',
    shelf: MAP_SHELF,
    stage: maps.stage,
    toolbox: maps.toolbox,
    challenges: maps.challenges,
    pictureGroups: maps.pictureGroups,
    freeStarter: null,
    traces: [],
    guides: [],
    starters: maps.starters,
    open: maps.open,
    ...(maps.guide === undefined ? {} : { guide: `/l/${maps.guide}` }),
  };
}

/** The workshop of that kind in this build's content, if there is one. */
export function workshopOf(kind: Workshop['kind']): Workshop | undefined {
  if (kind === 'studio') {
    const studio = catalog.studio();
    return studio === undefined ? undefined : studioWorkshop(studio);
  }
  const maps = catalog.maps();
  return maps === undefined ? undefined : mapsWorkshop(maps);
}

/** A program with def update() runs as a game (▶ keeps going until ■), like the lessons' games. */
export const isGameCode = (code: string): boolean => /^def update\(\s*\):/m.test(code);

/** A game draws nothing until its first frame: its thumbnail calls draw() once. */
export const thumbCode = (code: string): string =>
  /^def draw\(\s*\):/m.test(code) ? `${code}\ndraw()\n` : code;
