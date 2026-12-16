import { loadPyodide, type PyodideAPI } from 'pyodide';
import { translateError } from './errors';
import { HOST_SOURCE } from './pyquest/host.py.ts';
import { PYQUEST_SOURCE } from './pyquest/pyquest.py.ts';
import { TOBLOCKS_SOURCE } from './pyquest/toblocks.py.ts';
import {
  DEFAULT_STAGE,
  type BlockNode,
  type BlockTree,
  type Call,
  type DrawEvent,
  type Files,
  type GameInput,
  type ProblemCall,
  type ProblemRun,
  type RunError,
  type RunOptions,
  type RunResult,
  type StageSize,
} from './types';

const DEFAULT_MAX_LINES = 1_000_000;
/** A problem's function, once per test: far more than any level 1 solution needs, small enough to stop fast. */
const PROBLEM_MAX_LINES = 200_000;
/** The replay keeps at most this many steps (spec 2026-12-16 §5.2). */
export const MAX_TRACE_STEPS = 500;
const SITE = '/home/pyodide/pqlib';

type RawResult = {
  events: DrawEvent[];
  vars: Record<string, number | string | boolean>;
  stoppedByLimit: boolean;
  calls: Call[];
  callsTruncated?: true;
  error?: { type: string; msg: string; line: number | null };
};

type HostFn = (...args: unknown[]) => string;

/** Real Python (Pyodide) with the pyquest library. Works on Node (tests, content:check) and in a Web Worker. */
export class PyRunner {
  private constructor(
    private readonly runScriptFn: HostFn,
    private readonly startGameFn: HostFn,
    private readonly stepFn: HostFn,
    private readonly toBlocksFn: HostFn,
    private readonly setAssetsFn: HostFn,
    private readonly runProblemFn: HostFn,
  ) {}

  /** The picture names in the library, so draw_image can check a path. */
  setAssets(ids: readonly string[]): void {
    this.setAssetsFn(JSON.stringify(ids));
  }

  /** indexURL: where pyodide.asm.wasm lives. Omit on Node; the page serves it from /pyodide/ (no CDN). */
  static async create(opts: { indexURL?: string } = {}): Promise<PyRunner> {
    const py: PyodideAPI = await loadPyodide(
      opts.indexURL === undefined ? {} : { indexURL: opts.indexURL },
    );
    // Pyodide's FS type does not resolve under skipLibCheck; this is the slice we use.
    const fs = py.FS as {
      mkdirTree(path: string): void;
      writeFile(path: string, data: string): void;
    };
    fs.mkdirTree(SITE);
    fs.writeFile(`${SITE}/pyquest.py`, PYQUEST_SOURCE);
    fs.writeFile(`${SITE}/pq_host.py`, HOST_SOURCE);
    fs.writeFile(`${SITE}/pq_toblocks.py`, TOBLOCKS_SOURCE);
    py.runPython(
      `import sys\nsys.path.insert(0, ${JSON.stringify(SITE)})\nimport pq_host, pq_toblocks`,
    );
    const host = py.pyimport('pq_host') as unknown as Record<string, HostFn>;
    const pick = (name: string): HostFn => {
      const fn = host[name];
      if (fn === undefined) throw new Error(`pq_host.${name} missing`);
      return fn;
    };
    const toBlocks = (py.pyimport('pq_toblocks') as unknown as Record<string, HostFn>)['to_blocks'];
    if (toBlocks === undefined) throw new Error('pq_toblocks.to_blocks missing');
    return new PyRunner(
      pick('run_script'),
      pick('start_game'),
      pick('step'),
      toBlocks,
      pick('set_assets'),
      pick('run_problem'),
    );
  }

  /** Runs the program once and returns every draw event it made (script mode). */
  runScript(files: Files, main: string, opts: RunOptions): Promise<RunResult> {
    const raw = this.runScriptFn(
      JSON.stringify(files),
      main,
      opts.seed,
      opts.maxEvents,
      opts.maxLines ?? DEFAULT_MAX_LINES,
      ...stageArgs(opts.stage),
    );
    return Promise.resolve(toResult(raw));
  }

  /** Runs the module so update()/draw() exist (game mode). */
  startGame(
    files: Files,
    main: string,
    opts: { seed: number; maxLines?: number; stage?: StageSize },
  ): Promise<RunResult> {
    const raw = this.startGameFn(
      JSON.stringify(files),
      main,
      opts.seed,
      opts.maxLines ?? DEFAULT_MAX_LINES,
      ...stageArgs(opts.stage),
    );
    return Promise.resolve(toResult(raw));
  }

  /**
   * Tư Duy Code (ADR 0019): runs the file, then calls call.fn once per case (each with a fresh copy of its args),
   * comparing with call.expects when given; replays call.trace step by step.
   */
  runProblem(files: Files, main: string, call: ProblemCall): Promise<ProblemRun> {
    const raw = this.runProblemFn(
      JSON.stringify(files),
      main,
      call.fn,
      JSON.stringify(call.cases),
      JSON.stringify(call.expects ?? null),
      JSON.stringify(call.trace ?? null),
      call.maxLines ?? PROBLEM_MAX_LINES,
      call.maxSteps ?? MAX_TRACE_STEPS,
      JSON.stringify(call.forbid ?? []),
    );
    return Promise.resolve(toProblemRun(raw));
  }

  /** Parses Python into a block tree (ADR 0003). Syntax errors come back in Vietnamese, not thrown. */
  parseBlocks(source: string): BlockTree {
    const raw = JSON.parse(this.toBlocksFn(source)) as
      | { ok: true; statements: BlockNode[] }
      | { ok: false; type: string; msg: string; line: number | null };
    if (raw.ok) return raw;
    return { ok: false, line: raw.line, messageVi: translateError(raw.type, raw.msg, raw.line) };
  }

  /** One frame: update() then draw(); returns that frame's draw events. */
  step(input: GameInput): RunResult {
    const { keys, tapped, pointer = { x: 0, y: 0 }, clicked = false } = input;
    return toResult(this.stepFn(JSON.stringify(keys), tapped, pointer.x, pointer.y, clicked));
  }
}

/** WIDTH and HEIGHT for this run's Python (ADR 0009). */
function stageArgs(stage: StageSize = DEFAULT_STAGE): [number, number] {
  return [stage.width, stage.height];
}

type RawError = { type: string; msg: string; line: number | null };

function toError(e: RawError): RunError {
  return {
    line: e.line,
    messageVi: translateError(e.type, e.msg, e.line),
    raw: `${e.type}: ${e.msg}`,
  };
}

type RawCase = Omit<ProblemRun['cases'][number], 'error'> & { error?: RawError };

function toCase<T extends RawCase>(c: T): Omit<T, 'error'> & { error?: RunError } {
  const { error, ...rest } = c;
  return error === undefined ? rest : { ...rest, error: toError(error) };
}

function toProblemRun(json: string): ProblemRun {
  const raw = JSON.parse(json) as Omit<ProblemRun, 'error' | 'cases' | 'trace'> & {
    error?: RawError;
    cases: RawCase[];
    trace?: RawCase & { steps: NonNullable<ProblemRun['trace']>['steps']; truncated: boolean };
  };
  const run: ProblemRun = { forbidden: raw.forbidden, cases: raw.cases.map(toCase) };
  if (raw.error !== undefined) run.error = toError(raw.error);
  if (raw.missing === true) run.missing = true;
  if (raw.trace !== undefined) run.trace = toCase(raw.trace);
  return run;
}

function toResult(json: string): RunResult {
  const raw = JSON.parse(json) as RawResult;
  const result: RunResult = {
    events: raw.events,
    vars: raw.vars,
    stoppedByLimit: raw.stoppedByLimit,
    calls: raw.calls,
  };
  if (raw.callsTruncated === true) result.callsTruncated = true;
  if (raw.error !== undefined) {
    result.error = {
      line: raw.error.line,
      messageVi: translateError(raw.error.type, raw.error.msg, raw.error.line),
      raw: `${raw.error.type}: ${raw.error.msg}`,
    };
  }
  return result;
}
