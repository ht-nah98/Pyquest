# Rùa Họa Sĩ: đợt 1 — kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (HLV đã chọn làm tại chỗ, không gọi
> subagent). Các bước dùng `- [ ]`.

**Goal:** turtle commands in `pyquest`, step-by-step values while the turtle draws, and a draft course
`rua-hoa-si` with stages 1–2 (6 lessons), hidden from children until the HLV reads it.

**Architecture:**
- The turtle lives in `pyquest.py`. Every command emits a `turtle` event: place, heading, and the child's variables
  at that moment. With the pen down, `forward` also emits the `line` events that already exist, so drawing,
  grading (`matches`) and the 📞 calls panel work unchanged.
- The stage draws the turtle marker at the last `turtle` event it has shown.
- During the replay, the code screen shows that event's variables in `VarWatch`.

**Tech Stack:** Python string in TS, React, Blockly, vitest, Playwright. No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-02-rua-hoa-si-design.md`

## Global Constraints

- Command names follow Python's `turtle` module: `forward`, `backward`, `left`, `right`, `penup`, `pendown`,
  `pencolor`.
- The turtle starts at the centre (`WIDTH / 2`, `HEIGHT / 2`), heading 0 = right. `left(90)` turns it to face up
  (screen y grows downward). The pen starts down, black, width 3.
- The course is `draft: true` (only the coach sees it) until the HLV reads it (§9.5).
- Slides ≤ 280 characters, one idea per slide, written for **lớp 4**. Code and commits are in English.
- `packages/*` never touch the DOM. No `Math.random` in the runtime.
- The overlay is z-[85]. Screenshots are taken at 1280×720, 1866×966 and on iPad, after the run finishes.

## Review Focus

- `forward` with a non-number (`forward("10")`) → a Vietnamese error on the child's line.
- A turtle inside `def` and `for`: `vars` shows the function's locals together with the module's variables.
- `penup()` then `forward` → the turtle moves and draws no line; the marker is still there.
- A program that never uses the turtle → no marker is drawn, and replay timing does not change.
- Huge loops (`for i in range(100000)`) → the existing event limit stops them; the marker is not repainted
  quadratically past 5000 events.

---

### Task 1: turtle commands in the runtime

**Files:**
- `packages/runtime/src/pyquest/pyquest.py.ts`
- `packages/runtime/src/types.ts`
- `packages/runtime/src/runner.test.ts`
- `content/reference/pyquest.json`
- `docs/adr/0015-turtle-commands.md`

**Produces:**

```ts
{ t: 'turtle'; x: number; y: number; heading: number; pen: boolean;
  vars?: Record<string, number | string | boolean> } & By
```

- `heading` is in degrees, 0 = right, counter-clockwise on screen.
- `vars`: the plain values (bool/int/float/str, strings ≤ 30 characters) of the first frame outside the library —
  its locals if it is a function, then the module globals (locals win). Leave out names starting with `_`, WIDTH,
  HEIGHT, and modules/functions.

**Tests** (`runner.test.ts`, real Pyodide):
- Square: 4 × (`forward(100)`, `left(90)`) gives 4 `line` events with the corners (300,300) → (400,300) →
  (400,200) → (300,200) → (300,300) on a 600 × 600 stage. The last `turtle` event is at (300,300) with heading 0.
- `penup(); forward(50)` gives no line, and the turtle is at x = 350.
- `pencolor("red")` gives a red line; `backward(10)` moves the turtle back.
- `for i in range(3): forward(10)` → the turtle events' `vars.i` are 0, 1, 2.
- Inside `def step(size): forward(size)`, `vars.size` is 20.
- `forward("a")` → an error whose `messageVi` names `n`.
- `clear()` does not move the turtle. Each run starts fresh (`_reset`).

**Reference:** add 📘 entries for all 7 commands, with `lesson` set to the first lesson that teaches each one.

### Task 2: the stage draws the turtle; replay calls back per event

**Files:**
- `apps/web/src/stage/render.ts`: `drawEvent` ignores `turtle`.
- `apps/web/src/stage/render.ts`: new `drawTurtle(ctx, e)`, a green arrow-head 18 px long pointing along
  `heading`, outlined in ink.
- `apps/web/src/stage/Stage.tsx`:
  - `repaintAll` draws the last shown `turtle` event on top.
  - `replay(events, msPerEvent?, onStep?)`: `onStep(e)` runs after each event is shown.
  - Waits `TURTLE_MS = 120` ms after each `turtle` event, and 0 ms after lines when the run has turtle events.
  - Repaints (so there is one marker) only after `turtle` events.
- Tests: `apps/web/src/stage/render.test.ts`: `drawEvent` on `turtle` draws nothing.
- `apps/web/src/features/code/CallPanel.tsx`: `eventAsCall` returns null for `turtle`.
- The checker's `raster` already ignores unknown events. Add a test that a `turtle` event paints no cell.

### Task 3: blocks

**Files:** `packages/blocks/src/defs.ts`, `generator.ts`, `toolbox.ts`,
`packages/runtime/src/pyquest/toblocks.py.ts`, `packages/blocks/src/roundtrip.test.ts`

**New blocks:**
- `pq_forward` (N), `pq_backward` (N), `pq_left` (DEG), `pq_right` (DEG): number inputs.
- `pq_penup`, `pq_pendown`: no inputs.
- `pq_pencolor` (COLOR): a text input.
- New toolbox category "🐢 Rùa", coloured like Vẽ. Defaults: forward 100, left 90, pencolor "red".
- Block labels in Vietnamese: "rùa đi tới", "rùa lùi", "quay trái … độ", "quay phải … độ", "nhấc bút", "hạ bút",
  "màu bút".

**Tests:** each command round-trips code → blocks → code unchanged, and none becomes `pq_raw`.

### Task 4: values at each step on the code screen

**Files:** `apps/web/src/features/code/CodeScreen.tsx`, `apps/web/src/features/code/RunPanel.tsx`

- Add `VarWatch({ result, step })`. When `step` (a vars record) is given, show it instead of `result.vars`, with
  the label `👣 Bước này:`.
- `CodeScreen` keeps `stepVars`, set by `replay`'s `onStep` for `turtle` events that have `vars`, and cleared when
  the replay ends.
- During the replay, `data-testid="var-watch"` gets `data-steps` = the number of steps shown, so tests count
  instead of catching a passing value (§9.8).

### Task 5: draft course `rua-hoa-si`, stages 1–2

**Files:**
- `content/courses/rua-hoa-si/course.json`: `draft: true`, stage 600 × 600, roadmap of the 6 stages, parts per
  stage.
- `content/courses/rua-hoa-si/lessons/r01.json` … `r06.json`.

**Lessons** (each has understand, design, code and playtest steps; 2 exercises; goals `noError` + `matches`, and
`called` where a command must be used):

| Bài | Ý mới | Bài tập |
|---|---|---|
| r01 Rùa đi thẳng | `forward`, a sequence | an L-shaped line; a step |
| r02 Quay | `left`/`right` 90, 180 | rectangle with 8 commands; arrow-shaped path |
| r03 Nhấc bút, màu bút | `penup`/`pendown`/`pencolor` | dashed line; two coloured lines |
| r04 Lặp vẽ hình vuông | `for _ in range(4)` | square; 2 squares side by side |
| r05 Lặp nhiều lần | `range(n)` | 5-step staircase; zigzag |
| r06 Biến `i` trong vòng lặp | `forward(i * 10)` | square spiral; growing stairs (see `i` in 👣) |

- The design step of r04–r06 has a quiz: read the code, guess the picture or the value of `i`.
- The robot puzzles come in đợt 2 (spec §6).
- `content:check` must pass: every solution passes, every starter fails.

### Task 6: e2e and screenshots

New `apps/web/e2e/turtle.spec.ts` and `turtle-ipad.spec.ts`, signed in as the coach (the course is a draft):
- Open r04 exercise 1 and type the solution. ▶ shows the square; `goal-…-same` is ok.
- `var-watch[data-steps]` > 0 is reached during the replay.
- The child does not see the course card.
- Screenshots at 1280, 1866 and iPad.

### Task 7: docs and full checks

**Docs:**
- `AGENTS.md` §1: the learners are lớp 4, who did CodeQuest worlds 1–6.
- `docs/architecture/overview.md`: turtle, `VarWatch` per step, and a screen×button row if anything changed.
- `docs/roadmap/dot-2.md`
- `docs/glossary.md`: rùa → turtle.

**Checks:** lint, typecheck, test, content:check and the full e2e, one after another.
