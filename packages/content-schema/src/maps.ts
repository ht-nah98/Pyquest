import { z } from 'zod';
import { StudioChallengeSchema, StudioPictureGroupSchema, StudioTemplateSchema } from './studio';

/** Ids that appear twice in a list, for a zod issue. */
function duplicate(ids: readonly string[]): string | undefined {
  return ids.find((id, i) => ids.indexOf(id) !== i);
}

/**
 * content/maps/maps.json: the 🗺️ Bản đồ phiêu lưu card (spec 2026-12-03 §5.3). A new map starts from one of the
 * starters, a program that already runs: the child plays it first, then edits the letters of the map.
 */
export const MapsSchema = z
  .object({
    /** Children see the card only once the coach has read the starters and opened it (AGENTS.md §9.5). */
    open: z.boolean().default(false),
    stage: z.object({
      width: z.number().int().min(100).max(1200),
      height: z.number().int().min(100).max(1200),
    }),
    toolbox: z.array(z.string().min(1)).min(1),
    challenges: z.array(StudioChallengeSchema),
    starters: z.array(StudioTemplateSchema).min(1),
    pictureGroups: z.array(StudioPictureGroupSchema).default([]),
    /** 📖 the lesson that teaches the map blocks (spec 2026-12-03 §10), opened from the maps list. */
    guide: z.string().min(1).optional(),
  })
  .superRefine((m, ctx) => {
    const lists = {
      starters: m.starters.map((s) => s.id),
      challenges: m.challenges.map((c) => c.id),
      pictureGroups: m.pictureGroups.flatMap((g) => g.pictures),
    };
    for (const [path, ids] of Object.entries(lists)) {
      const dup = duplicate(ids);
      if (dup !== undefined)
        ctx.addIssue({ code: 'custom', message: `duplicate ${path} entry "${dup}"`, path: [path] });
    }
  });

export type Maps = z.infer<typeof MapsSchema>;
