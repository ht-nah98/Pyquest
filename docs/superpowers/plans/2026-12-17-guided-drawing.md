# 🪜 Vẽ từng bước Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Step-by-step guided drawings inside the 🎨 studio that teach how to break a picture into shapes.

**Architecture:** A new `guides` array in `studio.json` (zod), checked by content-check rule 16. A drawing remembers
`guide` and `step` in its `StudioMeta`. The studio editor swaps 💡 Thử thách for a step card. The stage gains a
`parts` overlay: faint done shapes, outlined focus shapes, labels on the look step.

**Tech Stack:** React, zod v4, Pyodide runtime, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-17-guided-drawing-design.md`

## Global Constraints

- No page scroll at 1280×720, 1866×966, iPad 1080×730.
- Children's text ≤ 200 per step, Vietnamese, grade-4 voice; code identifiers English.
- No new dependency. No new route. ✓ threshold 70%. Labels only when ≤ 24 shapes.

## Review Focus

- A guide removed from studio.json: the drawing opens as a free drawing (like a removed 📐 template).
- A saved `step` past the guide's last step (guide shortened): clamp to the last step.
- Two devices on different steps: the copy changed last wins (merge).
- A ▶ while the guide's model is still running: the score belongs to the step it was started for.
- The look step on a picture with many shapes (sky of stars): outlines only, no label pile.

---

### Task 1: Schema `guides`

**Files:** `packages/content-schema/src/studio.ts`, test `schema.test.ts`

**Produces:** `StudioGuideSchema`, `StudioGuide` type, `Studio.guides` (default `[]`); duplicate ids (also against
template ids) rejected; steps 2–6.

- [ ] Test: parses a guide; rejects 1 or 7 steps, duplicate id, id equal to a template id, text > 200.
- [ ] Implement, run `npx vitest run packages/content-schema`, commit.

### Task 2: content-check rule 16

**Files:** `tools/content-check/src/rules.ts`, `rules.test.ts`, `docs/conventions/content-authoring.md`

**Consumes:** `StudioGuide`. **Produces:** `checkGuide(studio, guide, py, err)`.

- [ ] Tests: a good guide passes; a step that does not extend the previous one fails ("step 2 does not continue
      step 1"); a step that adds no shape fails; a failing step code fails; a start equal to step 1 fails.
- [ ] Implement: runs `start` and each `code` (SEED, studio stage), blocks round trip like templates, shape events
      (not NOT_A_SHAPE) of each run must start with the previous run's shapes and be longer.
- [ ] Sabotage once by hand, see it caught; commit.

### Task 3: Guide progress helpers + storage

**Files:** `apps/web/src/features/studio/guide.ts` (+ test), `storage/store.ts`, `storage/merge.ts` (+ test),
`features/studio/drawings.ts`

**Produces:**
- `StudioMeta.guide?: string; step?: number`
- `guideStep(guide, step | undefined): number` clamp to `0..steps.length+1` (0 look, 1..n steps, n+1 finale)
- `stepKind(guide, i): 'look' | 'step' | 'finale'`
- `focusFrom(guideEvents[], i)`: number of shapes before step i (for the overlay)
- `createDrawing(..., template?: {id,title,guide?: true}, ...)` stores `guide` instead of `template`, starter = guide.start
- merge keeps `guide` like `template`; `step` follows the newer copy.

- [ ] Tests first, implement, commit.

### Task 4: Stage overlay `parts`

**Files:** `apps/web/src/stage/parts.ts` (+ test), `stage/Stage.tsx`

**Produces:** `StageHandle.parts(p: { events: DrawEvent[]; from: number; labels: boolean } | null)`.
`shapeLabel(e)` → 'chữ nhật' | 'tròn' | 'elip' | 'tam giác' | 'đa giác' | 'nét' | 'cung' | 'chữ' | 'ảnh' | null;
`shapeCenter(e)`; `outlinePath(ctx, e)`. Done shapes (index < from) at GHOST alpha; focus shapes at 0.55 with a
dashed gold outline; labels: outline in a colour by kind and a pill label at the centre. `ghost()` and `parts()` are
exclusive (setting one clears the other). `data-parts` attribute = `look` | `step` | `off` for e2e.

- [ ] Unit test `shapeLabel`, `shapeCenter`; implement; commit.

### Task 5: Studio list + editor UI

**Files:** `StudioList.tsx`, `TemplatePicker.tsx` (generic over `{id,title,level,code}` + optional `idea`),
`StudioEditor.tsx`, new `GuideCard.tsx`, `workshop.ts` (`guides`), `coach/review.ts` (+ test)

- [ ] 🪜 Vẽ từng bước button (`guide-mode`) opens the picker (`guide-<id>` cards); pick creates the drawing.
- [ ] Editor: guide drawing shows `GuideCard` (`guide-card`, `guide-step`, `guide-prev`, `guide-next`,
      `guide-show-hint`, `guide-hint`) in place of challenges; sets `parts` for the step; ▶ scores against the step's
      model (`guide-likeness`, ✓ at ≥70); finale turns the overlay off and shows no score.
- [ ] Review page: group "🪜 Vẽ từng bước" with `guide:<id>` items to `/studio`.
- [ ] Commit.

### Task 6: Content — 8 guides

**Files:** `content/studio/studio.json`

- [ ] Write ngoi-nha, may-troi, con-meo, cai-cay, con-ca, hang-rao, bau-troi-sao, den-long per spec §5.3, each
      start = import + clear. `npm run content:check` green.

### Task 7: e2e + screenshots + docs

**Files:** `apps/web/e2e/studio-guide.spec.ts`, `studio-guide-ipad.spec.ts`, `docs/architecture/overview.md`
(screen × button row), `docs/glossary.md`, AGENTS.md §1 if needed, ADR 0020 (studio guides).

- [ ] e2e: pick 🐱, look step shows labels (`data-parts=look`), next, type the hint line, ▶, likeness shows, reload
      keeps the step, last step turns overlay off; no page scroll at 1280/1866/iPad; screenshots opened.
- [ ] Full gates: lint, typecheck, test, content:check, full e2e, build size. Commit.
