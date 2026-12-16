# Tư Duy Code (level 1) Implementation Plan

> **For agentic workers:** native execution (superpowers:executing-plans); HLV has not allowed Claude subagents.
> Antigravity (Gemini) reviews via `omc ask antigravity`. HLV asked for autonomous work through to the end (16/12).

**Goal:** a code-only course where each exercise is a function graded by tests and the child watches their own code run.

**Architecture:** lessons get a `problems` array (separate from block `exercises`, so no block code changes). The
runtime gains `runProblem` (Python host: run module, call the function per case, compare, optionally trace one case
line by line). The web routes `/l/:id/code` to a new ProblemScreen when the lesson has problems. Two slide widgets:
`traceQuiz` (precomputed trace of the sample solution, quiz gates self mode) and `tryOwn` (playtest).

**Spec:** `docs/superpowers/specs/2026-12-16-thinking-course-design.md`

## Global Constraints
- Headless packages: no DOM. Deterministic. Content in JSON, zod-checked, `content:check` green.
- Code/commits English; child text Vietnamese, ≤ 280 chars per statement; function names English.
- 1280×720 no page scroll on the problem screen; checked also at 1866×966 and 1080×730.
- No new dependency. Course `draft: true`.
- Trace cap 500 steps; per-case line limit.

## Review Focus
- Infinite loop in the child's function → case marked "chạy mãi", page stays responsive (line limit).
- Function missing / misspelt → one clear Vietnamese message, no crash.
- Returns `1` where `True` expected → fails (bool strict), message shows both values.
- `str()` in topic 4 → not done even if all tests pass, with the hint text.
- Child edits code after a run → old trace/results marked stale (cleared on edit).

---

### Task 1: Schema
`packages/content-schema/src/problem.ts` (ProblemSchema: id, title, statement ≤280, function, starter, solution, tests
[{args, expect, shown?}] ≥5 with exactly 2 shown, level 1–3, view 'boxes', traceTest, hints?, forbid?, draft?),
`lesson.ts` (`problems?`, `playtestProblem?`; code step ↔ exercises xor problems; unique ids),
`slide.ts` (widget kinds `traceQuiz`, `tryOwn`), `lessonHead.ts` (head exercises from problems too). Tests in schema.test.ts.

### Task 2: Runtime `runProblem`
`host.py.ts` `run_problem(files_json, main, fn, cases_json, trace_json, max_lines, max_steps, forbid_json)`;
`runner.ts` `PyRunner.runProblem(...)`; `types.ts` `ProblemRun`, `TraceStep`, `Val`. Tests: pass/fail, bool strict,
float tolerance, error per case, missing function, syntax error, infinite loop, forbid, trace steps/ret/truncation,
determinism.

### Task 3: Pure web logic + content:check
`apps/web/src/features/problem/progress.ts` (unlock in order, 3★ never blocks, code step done when all ≤2★ done) with
tests; `tools/content-check` rules for problems and traceQuiz traces (+ `--write-traces`), with tests.

### Task 4: Problem screen
Worker protocol `problem`; `PyClient.runProblem`; `ProblemScreen` (statement, examples, editor, Chạy thử / Nộp, test
dots, failure card, hints, forbid notice) + `TraceView` (variable boxes, line highlight, step controls, case picker).

### Task 5: Slide widgets `traceQuiz`, `tryOwn`.

### Task 6: Content: `content/courses/tu-duy-code` (4 lessons, ~40 problems, slides).

### Task 7: e2e (problem flow, trace, iPad, coach), screenshots; docs (ADR 0019, glossary, content-authoring,
screens × buttons table); full checks; Antigravity review; fixes.
