# 🗺️ Bản đồ phiêu lưu — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A separate 🗺️ Bản đồ phiêu lưu card where a grade-4 child writes a tile map as rows of letters, runs it, and walks
a pixel character on it; plus every child-friendly library picture opened in the 🎨 Xưởng vẽ.

**Architecture:** Two new `pyquest` commands (`draw_map`, `map_tile`) do auto-tiling in Python and emit **one** `map`
draw event; the web renders it from one sprite sheet `map-tiles.png` and caches the tile layer. The maps card reuses
the studio list/editor through a small `Workshop` config (prefix `map:`, route `/maps`, content `content/maps/maps.json`);
the editor runs `update()` code with the existing `useGameLoop`. All new pictures are drawn by a Pillow script from
letter grids.

**Tech Stack:** TypeScript, React, zod, Pyodide (Python in `pyquest.py.ts`), Blockly, vitest, Playwright, Pillow.

**Spec:** `docs/superpowers/specs/2026-12-03-studio-map-and-pixel-pictures-design.md`

## Global Constraints

- Headless packages never touch DOM; runtime deterministic (no `Math.random`, `Date.now`), AGENTS.md rules 1–2.
- No new dependency (rule 10). Pillow is already used by `tools/assets/clean.py`.
- Child-facing text Vietnamese with diacritics, short; code, names, commits English (rule 7).
- Map letters, uppercase after normalising: `C` or `.` grass, `D` road, `N` water, `G` wood, `T` pine, `X` round tree,
  `H` flower, `B` bush, `R` fence, `S` stone, space empty. Unknown letter error, exactly:
  `Bản đồ không có ô "Q". Các ô có: C D N G T X H B R S`.
- Tile art 15×15 px, drawn ×2 = **30 px** cells, map at most 20×20 cells on the 600×600 stage.
- Characters 16×16, 8 frames: `0–1` down, `2–3` left, `4–5` right, `6–7` up.
- Code screen fits 1280×720 with no page scroll; screenshots 1280×720, iPad 1080×730, 1866×966 (§9.10).
- Overlay z-index `z-[85]` above Blockly flyout (§9.12). One shared component per shared control (§9.11).
- The 🗺️ card is visible to students only when `maps.json` has `"open": true`; ships with `false` (§9.5).
- Never mark "HLV đọc lại / dạy thử" done (§9.7).

## Review Focus

1. **Ragged / empty map** (`[]`, rows of different length, a 25-letter row): expect no error, missing cells empty, cells
   beyond 600 not drawn → Task 3 test `draw_map_ragged_rows`.
2. **`map_tile` outside the map** (negative x, y past last row): returns `" "`, never IndexError → Task 3 test
   `map_tile_outside`.
3. **Map redrawn every frame** in `draw()` at 60 fps: the tile layer is rendered once and reused while rows are
   unchanged → Task 4 test `map layer is cached for identical events`.
4. **Child edits the map while the game runs** (presses ▶ again): new rows show, no stale cache → Task 4 same test,
   second half (different rows ⇒ redraw).
5. **iPad, no keyboard:** holding ➡️ on the arrow pad moves the character until the finger lifts, and lifting outside the
   button still releases → Task 6 e2e `maps-ipad.spec.ts`.

---

### Task 1: Open every child-friendly library picture in the 🎨 Xưởng vẽ

**Files:**
- Modify: `content/studio/studio.json` (`pictureGroups`), `content/assets/library/manifest.json` (`label` fields)

**Interfaces:**
- Produces: picture group ids `nhan-vat` (hero-*, boss-*), `quai-nho` (mob-*), plus every `deco-*` and `item-*` not yet in a
  group added to the existing `cay-hoa` / `do-vat` groups or a new `canh-vat` group.

- [ ] **Step 1:** List what is missing with a command, not by eye (§9.2):
  `python3 -c` over manifest ids minus grouped ids, excluding prefixes `skill- fx- shot- pipe- ground- background bird`.
- [ ] **Step 2:** Add the groups and a Vietnamese `label` to each newly opened picture (gentle monster names:
  "Nấm tinh nghịch", "Ma nhỏ", "Dơi con"…). Dark-themed decos (`deco-haunted`, `deco-dead`, `deco-burnt`, `deco-ash`) stay out.
- [ ] **Step 3:** `npm run content:check` → green (it already refuses an unknown id or a picture with no label). Break it on
  purpose once (remove one label) to see it go red, then restore.
- [ ] **Step 4:** `npx playwright test e2e/studio.spec.ts` → green; screenshot the open 🖼️ panel at 1280×720 and look at it.
- [ ] **Step 5:** Commit `feat(studio): open characters, monsters and every deco picture in the picture panel`.

### Task 2: Pixel art script — map tiles, four walking characters, farm objects

**Files:**
- Create: `tools/assets/pixel_art.py`, `tools/assets/test_pixel_art.py`
- Create (output): `content/assets/library/map-tiles.png`, `hero-boy.png`, `hero-girl.png`, `pet-cat.png`, `pet-dog.png`,
  `farm-house.png` (48×48), `farm-well.png`, `farm-barrel.png`, `farm-mailbox.png`, `farm-scarecrow.png`,
  `farm-crops.png`, `farm-boat.png`; manifest entries (`pixel: true`, `credit: "drawn-by-script"`, Vietnamese label)
- Modify: `package.json` script `assets:pixel` → `python3 tools/assets/pixel_art.py`

**Interfaces:**
- Produces: sheet `map-tiles` = 15×15 frames in one horizontal strip, **57 frames**, order fixed (ADR 0017 repeats it):
  `0–2` grass variants · `3–18` road by mask · `19–34` water by mask · `35` wood · `36–51` fence by mask ·
  `52` pine · `53` round tree · `54` flower · `55` bush · `56` stone. Mask = N 1 | E 2 | S 4 | W 8 (neighbour of same kind).
  Objects (52–56) have transparent background; they are drawn over a grass frame.

- [ ] **Step 1:** Test `test_map_tiles_sheet`: after running the script into a temp dir, `map-tiles.png` is 855×15 (57×15),
  RGBA; frame 0 has no transparent pixel; frame 52 has some. Test `test_characters`: each character PNG is 128×16, 8
  frames, frames 0 and 1 differ. Run `python3 -m pytest tools/assets/test_pixel_art.py` → FAIL.
- [ ] **Step 2:** Implement `pixel_art.py`: each picture is a list of strings plus a palette dict (`"g": (106,190,48)`…);
  auto-tile frames are composed from a base fill plus edge strips chosen by mask; `main(out_dir)` writes PNGs and
  upserts manifest entries. One shared palette, outlines dark, no smoothing. Nothing resembling an existing game's
  characters (rule 11).
- [ ] **Step 3:** Tests → PASS. Run `npm run assets:pixel`.
- [ ] **Step 4:** Make a preview sheet `assets/previews/map-pixel-preview.png` (every picture ×4 plus a sample 10×8 map
  laid out with the tiles) and **open it and look**. Fix seams before going on.
- [ ] **Step 5:** `npm run content:check` → green. Commit `feat(assets): script-drawn map tiles, walking characters and farm objects`.
  **Stop and show the preview to HLV** (spec §6 đợt 2); redraw what HLV rejects before Task 5's starters use it.

### Task 3: `draw_map` and `map_tile` in `pyquest` (ADR 0017)

**Files:**
- Modify: `packages/runtime/src/pyquest/pyquest.py.ts`, `packages/runtime/src/types.ts`
- Create: `docs/adr/0017-tile-maps.md`
- Test: `packages/runtime/src/runner.test.ts`

**Interfaces:**
- Produces Python: `draw_map(rows, x=0, y=0)`, `map_tile(rows, x, y) -> str` (map assumed at 0,0; one-letter uppercase
  string or `" "`), both in `__all__`.
- Produces event: `{ t: 'map'; x: number; y: number; cols: number; rows: number; cells: number[] }` added to `DrawEvent`.
  `cells.length === cols * rows * 2`: for cell (c, r) at `2*(r*cols+c)` the ground frame, next the object frame; `-1` = none.
  `cols` = longest row clipped to `ceil((600 - x) / 30)`, `rows` likewise for height.

- [ ] **Step 1:** Failing tests in `runner.test.ts`:
  - `draw_map emits one map event`: `draw_map(["CN", "DT"])` → exactly one event `t:'map'`, `cols 2, rows 2`;
    cell (1,1) ground ∈ 0–2 and object 52.
  - `auto-tiling`: a 3×3 block of `N` inside a ring of `C` (5×5 map) → centre water frame is `19 + 15`; the block's
    top-left is `19 + (2|4)`; a lone `N` at the map corner (0,0) counts the two off-map sides as water: `19 + (1|8)`.
  - `grass variant is deterministic`: same rows twice → identical `cells`.
  - `draw_map_ragged_rows`: `draw_map([])` no event error; `["CCCC", "C"]` → cell (3,1) is `-1, -1`; a 25-letter row → `cols 20`.
  - `lowercase and dot`: `"n."` equals `"NC"`.
  - `unknown letter`: `"Q"` → error message exactly the Global Constraints text.
  - `rows not a list of strings`: `draw_map("CC")` → Vietnamese error `Bản đồ phải là một danh sách các dòng chữ`.
  - `map_tile`: on `["CN"]`, `map_tile(rows, 45, 10) == "N"`, `map_tile(rows, 5, 5) == "C"`.
  - `map_tile_outside`: `(-1, 0)`, `(0, 30)`, `(90, 0)` → `" "`.
- [ ] **Step 2:** `npm run test -w packages/runtime` → those FAIL.
- [ ] **Step 3:** Implement in `pyquest.py.ts` (and the `DrawEvent` member in `types.ts`). Grass variant =
  `(c * 7 + r * 13) % 3`. A road/water/fence mask counts neighbours of the same letter; for water, a neighbour off the
  map counts as water (a pond touching the edge has no shore there). `draw_map` counts as one event against the 5000 cap.
- [ ] **Step 4:** Tests PASS. Write ADR 0017 (context, decision incl. the frame table and the event shape, consequences).
- [ ] **Step 5:** Commit `feat(runtime): draw_map and map_tile with auto-tiling, ADR 0017`.

### Task 4: Render the `map` event, blocks, Python → blocks, checker, 📘 Thư viện

**Files:**
- Modify: `apps/web/src/stage/render.ts` (+ `render.test.ts`), `packages/blocks/src/defs.ts`, `generator.ts`,
  `toolbox.ts`, `roundtrip.test.ts`, `packages/runtime/src/pyquest/toblocks.py.ts`, `packages/checker/src/check.ts`
  (+ `check.test.ts`), `content/reference/pyquest.json`, `apps/web/src/features/code/CallPanel.tsx` if it lists commands

**Interfaces:**
- Consumes: Task 3 event; sheet `map-tiles` (Task 2).
- Produces: blocks `pq_draw_map` (statement, inputs `ROWS` value, `X`, `Y`) and `pq_map_tile` (value, inputs `ROWS`, `X`,
  `Y`; Điều kiện group); `drawEvent` handles `'map'`.

- [ ] **Step 1:** Failing tests:
  - `render.test.ts` `map event draws ground then object frames at 30 px` (spy on `drawImage`: cell (0,0) ground then object,
    target size 30×30, smoothing off).
  - `render.test.ts` `map layer is cached for identical events`: two identical map events → the tile layer is built once;
    a different `cells` → built again.
  - `roundtrip.test.ts`: `ban_do = ["CN"]\ndraw_map(ban_do)` and `if map_tile(ban_do, x, y) != "N":\n    x = x + 3` round-trip.
  - `check.test.ts`: `matches` treats two equal map events as equal and different `cells` as different.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Cache: module-level offscreen canvas keyed by
  `JSON.stringify([x, y, cols, rows, cells])`. **Step 4:** PASS; add the 📘 entry (table of letters with each tile picture,
  empty `lesson`).
- [ ] **Step 5:** `npm run lint && npm run typecheck && npm run test` → green. Commit `feat: map event rendering, map blocks, checker and library entry`.

### Task 5: Maps content, schema and content-check rule

**Files:**
- Create: `packages/content-schema/src/maps.ts` (export from `index.ts`), `content/maps/maps.json`
- Modify: `packages/content-schema/src/schema.test.ts`, `tools/content-check/src/rules.ts` (+ `rules.test.ts`),
  `tools/content-check/src/main.ts`, `apps/web/src/content/catalog.ts`

**Interfaces:**
- Produces `MapsSchema`: `{ open: boolean (default false), stage, toolbox, challenges: StudioChallenge[],
  starters: StudioTemplate[] (min 1, unique ids), pictureGroups: StudioPictureGroup[] }`; `type Maps`.
  `catalog.maps(): Maps | undefined` (glob `@content/maps/maps.json`).
- Content: three starters `khu-vuon` ⭐, `ao-ca` ⭐⭐ (uses `map_tile` to refuse water), `nong-trai` ⭐⭐⭐ (house, bridge,
  fence, chest to pick up, frame by direction); 5 challenges from spec §5.3; toolbox = studio toolbox +
  `pq_draw_map`, `pq_map_tile`, `pq_def`, `pq_global`, `pq_key_held`; picture groups: map characters, farm objects, Task 1 groups.

- [ ] **Step 1:** Failing tests: schema refuses no starters and duplicate starter ids; `open` defaults false. Rules test
  `checkMaps` refuses: a starter with no `def update`, a starter using a block not in the toolbox, a starter that errors
  in its first 60 game steps, an unknown picture id.
- [ ] **Step 2:** FAIL → implement `checkMaps` beside `checkStudio` (same helpers: parse blocks, run on stage, then run the
  game 60 steps with no keys and 60 with `right` held) → PASS.
- [ ] **Step 3:** Write `maps.json`. `npm run content:check` → green; break one starter on purpose, see red, restore.
- [ ] **Step 4:** Commit `feat(content): maps.json with three map starters and challenges (draft)`.

### Task 6: 🗺️ card, `/maps` list and editor that runs games, arrow pad

**Files:**
- Create: `apps/web/src/features/studio/workshop.ts` (+ test), `apps/web/src/stage/ArrowPad.tsx`,
  `apps/web/e2e/maps.spec.ts`, `apps/web/e2e/maps-ipad.spec.ts`
- Modify: `drawings.ts` (prefix parameter), `StudioList.tsx`, `StudioEditor.tsx`, `TemplatePicker.tsx`,
  `apps/web/src/app/routes.tsx`, `features/course/CourseList.tsx`, `features/coach/CoachStudent.tsx`, `CoachCode.tsx`,
  the screen × button table in `docs/architecture/overview.md`

**Interfaces:**
- Consumes: `catalog.maps()` (Task 5).
- Produces: `type Workshop = { kind: 'studio' | 'maps'; prefix: 'studio:' | 'map:'; base: '/studio' | '/maps'; max: number;
  noun: string; stage; toolbox; challenges; pictureGroups; picks: StudioTemplate[]; pickMode: 'trace' | 'copy' }`;
  `studioWorkshop(): Workshop | undefined`, `mapsWorkshop(): Workshop | undefined`. `drawingsOf(states, prefix)`,
  `rowOf(id, prefix)`. Maps: `max 30`, noun `bản đồ`, `pickMode 'copy'` (starter code becomes the new map's code, no ghost
  or likeness). `<ArrowPad />` sets held arrow keys on the existing `GameInputs` through pointer down / up / cancel.

- [ ] **Step 1:** Failing unit tests: `drawingsOf(states, 'map:')` ignores `studio:` rows and vice versa; `workshop.test.ts`
  maps workshop has `max 30`, `pickMode 'copy'`.
- [ ] **Step 2:** Implement: parametrize list/editor by `Workshop` (no copied components); routes `/maps`, `/maps/:drawingId`,
  `/coach/s/:userId/maps/:drawingId`; card `data-testid="to-maps"` shown when `maps` exists and (`open` or role coach);
  editor: code containing `def update` → ▶ starts `useGameLoop`, ⏹ stops, `<ArrowPad>` under the stage while running;
  ⬇️ saves the frame on screen. Coach student page lists maps in their own section.
- [ ] **Step 3:** Unit tests PASS. e2e `maps.spec.ts` (laptop): coach opens card → ➕ → pick ⭐ → ▶ → hold ArrowRight 500 ms →
  record the hero `sprite` x via the events helper (§9.8) and check it grew; rename and delete a map; the studio list does
  not show it. Student does not see the card while `open: false`. Screenshots 1280×720 and 1866×966 **after the run**,
  `expectNoPageScroll`.
- [ ] **Step 4:** e2e `maps-ipad.spec.ts`: hold ➡️ on the pad (touch down, wait, touch up off the button) → x grew then stops;
  screenshot iPad. Open each screenshot and look.
- [ ] **Step 5:** Full suites in turn (§9.4): `npm run lint`, `typecheck`, `test`, `content:check`, then `npm run e2e`.
  `npm run build` and read the bundle sizes (§9.6). Update `docs/roadmap/dot-2.md`, glossary (`bản đồ`, `ô`), overview.
  Commit `feat(maps): adventure map card with game-running editor and arrow pad (hidden for students)`.

## After the plan

Report to HLV: what is green with numbers, screenshot paths, bundle size change, and that the 3 starters, challenge
texts and picture names wait for HLV to read and try in class before `"open": true`.
