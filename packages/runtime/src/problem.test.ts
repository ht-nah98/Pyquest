import { beforeAll, describe, expect, test } from 'vitest';
import { MAX_TRACE_STEPS, PyRunner, type ProblemCall } from './index';

let py: PyRunner;
beforeAll(async () => {
  py = await PyRunner.create();
});

const SUM =
  'def sum_to(n):\n    s = 0\n    for i in range(1, n + 1):\n        s = s + i\n    return s\n';
const solve = (code: string, call: Partial<ProblemCall> = {}) =>
  py.runProblem({ 'main.py': code }, 'main.py', {
    fn: 'sum_to',
    cases: [[3], [5]],
    expects: [6, 15],
    ...call,
  });

describe('runProblem: grading (ADR 0019)', () => {
  test('a right function passes every case and says what it returned', async () => {
    const r = await solve(SUM);
    expect(r.error).toBeUndefined();
    expect(r.cases).toEqual([
      { ok: true, got: 6, stopped: false },
      { ok: true, got: 15, stopped: false },
    ]);
  });

  test('a wrong function fails the cases it gets wrong', async () => {
    const r = await solve('def sum_to(n):\n    return n * 2\n');
    expect(r.cases.map((c) => c.ok)).toEqual([true, false]);
    expect(r.cases[1]?.got).toBe(10);
  });

  test('True is not 1; 6.0 is 6; lists compare item by item, a tuple counts as a list', async () => {
    const r = await py.runProblem({ 'main.py': 'def f(x):\n    return x\n' }, 'main.py', {
      fn: 'f',
      cases: [[1], [6.0], [[1, 2]], [[1, 2]]],
      expects: [true, 6, [1, 2], [1, 3]],
    });
    expect(r.cases.map((c) => c.ok)).toEqual([false, true, true, false]);
    const t = await py.runProblem({ 'main.py': 'def f(x):\n    return (x, x)\n' }, 'main.py', {
      fn: 'f',
      cases: [[1]],
      expects: [[1, 1]],
    });
    expect(t.cases[0]?.ok).toBe(true);
  });

  test('each case gets a fresh copy of its args', async () => {
    const r = await py.runProblem(
      { 'main.py': 'def f(a):\n    a.append(9)\n    return len(a)\n' },
      'main.py',
      { fn: 'f', cases: [[[1]], [[1]]], expects: [2, 2] },
    );
    expect(r.cases.map((c) => c.ok)).toEqual([true, true]);
  });

  test('an error inside the function fails that case, in Vietnamese with its line', async () => {
    const r = await solve('def sum_to(n):\n    return 10 // (n - 3)\n');
    expect(r.cases[0]?.ok).toBe(false);
    expect(r.cases[0]?.error?.messageVi).toBe('Dòng 2: không chia cho 0 được.');
    expect(r.cases[1]?.ok).toBe(false);
  });

  test('an endless loop is stopped and marked, the next case still runs', async () => {
    const r = await solve('def sum_to(n):\n    while n > 4:\n        pass\n    return 6\n');
    expect(r.cases[0]).toEqual({ ok: true, got: 6, stopped: false });
    expect(r.cases[1]).toMatchObject({ ok: false, stopped: true });
  });

  test('a misspelt function, a syntax error, an endless loop at the top level', async () => {
    expect((await solve('def sum_too(n):\n    return 0\n')).missing).toBe(true);
    const bad = await solve('def sum_to(n)\n    return 0\n');
    expect(bad.error?.messageVi).toBe('Dòng 1: thiếu dấu hai chấm ở cuối dòng.');
    expect(bad.cases).toEqual([]);
    const loop = await solve(`${SUM}while True:\n    pass\n`);
    expect(loop.error?.messageVi).toContain('chạy mãi');
  });

  test('print() inside the function does no harm', async () => {
    const r = await solve('def sum_to(n):\n    print(n)\n    return n * (n + 1) // 2\n');
    expect(r.cases.every((c) => c.ok)).toBe(true);
  });

  test('without expects the cases only run', async () => {
    const r = await py.runProblem({ 'main.py': SUM }, 'main.py', {
      fn: 'sum_to',
      cases: [[3], [5]],
    });
    expect(r.cases).toEqual([
      { got: 6, stopped: false },
      { got: 15, stopped: false },
    ]);
  });

  test('forbidden names are found anywhere in the code', async () => {
    const r = await py.runProblem(
      { 'main.py': 'def digit_sum(n):\n    return sum(map(int, str(n)))\n' },
      'main.py',
      { fn: 'digit_sum', cases: [[123]], expects: [6], forbid: ['str'] },
    );
    expect(r.forbidden).toEqual(['str']);
    expect(r.cases[0]?.ok).toBe(true);
    const ok = await py.runProblem(
      {
        'main.py':
          'def digit_sum(n):\n    s = 0\n    while n > 0:\n        s += n % 10\n        n //= 10\n    return s\n',
      },
      'main.py',
      { fn: 'digit_sum', cases: [[123]], expects: [6], forbid: ['str'] },
    );
    expect(ok.forbidden).toEqual([]);
  });
});

describe('runProblem: the replay', () => {
  test('every line inside the function with its variables, then the return', async () => {
    const r = await solve(SUM, { trace: [2] });
    const steps = r.trace?.steps ?? [];
    expect(steps[0]).toEqual({ line: 2, fn: 'sum_to', vars: { n: 2 } });
    expect(steps[1]).toEqual({ line: 3, fn: 'sum_to', vars: { n: 2, s: 0 } });
    expect(steps.at(-1)).toEqual({ line: 5, fn: 'sum_to', vars: { n: 2, s: 3, i: 2 }, ret: 3 });
    expect(steps.map((s) => s.line)).toEqual([2, 3, 4, 3, 4, 3, 5, 5]);
    expect(r.trace).toMatchObject({ got: 3, stopped: false, truncated: false });
  });

  test('the same code and args give the same steps', async () => {
    const a = await solve(SUM, { trace: [4] });
    const b = await solve(SUM, { trace: [4] });
    expect(a.trace).toEqual(b.trace);
  });

  test(`at most ${String(MAX_TRACE_STEPS)} steps, then it says so; an endless loop still ends`, async () => {
    const long = await solve(SUM, { trace: [1000] });
    expect(long.trace?.steps).toHaveLength(MAX_TRACE_STEPS);
    expect(long.trace).toMatchObject({ truncated: true, got: 500500 });
    const loop = await solve('def sum_to(n):\n    while True:\n        n += 1\n', {
      cases: [],
      expects: [],
      trace: [1],
    });
    expect(loop.trace).toMatchObject({ stopped: true, truncated: true });
  });

  test('values the page cannot hold come as a short repr', async () => {
    const r = await py.runProblem(
      { 'main.py': 'def f(n):\n    d = {"a": 1}\n    big = 2 ** 80\n    return d\n' },
      'main.py',
      { fn: 'f', cases: [], expects: [], trace: [1] },
    );
    expect(r.trace?.steps.at(-1)?.vars).toEqual({
      n: 1,
      d: { repr: "{'a': 1}" },
      big: { repr: 'số rất dài' },
    });
    expect(r.trace?.got).toEqual({ repr: "{'a': 1}" });
  });
});

describe('runProblem: review fixes', () => {
  test('every call starts from fresh globals: a global total does not carry over', async () => {
    const r = await solve(
      'total = 0\ndef sum_to(n):\n    global total\n    for i in range(1, n + 1):\n        total = total + i\n    return total\n',
      { trace: [3] },
    );
    expect(r.cases.map((c) => c.ok)).toEqual([true, true]);
    expect(r.trace?.got).toBe(6);
  });

  test('a function that fails or never ends does not "return None" in the replay', async () => {
    const bad = await solve('def sum_to(n):\n    x = 1\n    return x // 0\n', {
      cases: [],
      expects: [],
      trace: [1],
    });
    expect(bad.trace?.steps.some((s) => 'ret' in s)).toBe(false);
    expect(bad.trace?.error?.messageVi).toContain('chia cho 0');
    const loop = await solve('def sum_to(n):\n    while True:\n        pass\n', {
      cases: [],
      expects: [],
      trace: [1],
      maxSteps: 100_000,
      maxLines: 300,
    });
    expect(loop.trace?.stopped).toBe(true);
    expect(loop.trace?.steps.some((s) => 'ret' in s)).toBe(false);
  });

  test('only the asked call returns in the replay, not a helper or a recursive call', async () => {
    const r = await py.runProblem(
      {
        'main.py':
          'def double(x):\n    return x * 2\ndef f(n):\n    if n == 0:\n        return 0\n    return double(1) + f(n - 1)\n',
      },
      'main.py',
      { fn: 'f', cases: [], trace: [2] },
    );
    const rets = (r.trace?.steps ?? []).filter((s) => 'ret' in s);
    expect(rets).toHaveLength(1);
    expect(rets[0]).toMatchObject({ fn: 'f', ret: 4 });
  });

  test('a huge number against a decimal fails instead of breaking the run', async () => {
    const r = await py.runProblem({ 'main.py': 'def f(x):\n    return 10 ** 400\n' }, 'main.py', {
      fn: 'f',
      cases: [[1]],
      expects: [1.5],
    });
    expect(r.cases[0]?.ok).toBe(false);
  });
});

describe('runProblem: which cell each step points at (Cấp 2 · dãy ô)', () => {
  const trace = (code: string, fn: string, args: unknown[]) =>
    py
      .runProblem({ 'main.py': code }, 'main.py', { fn, cases: [], trace: args })
      .then((r) => r.trace?.steps ?? []);

  test('for x in xs: the mark named x is always under the cell x holds, the for line included', async () => {
    const code = 'def total(xs):\n    s = 0\n    for x in xs:\n        s = s + x\n    return s\n';
    const steps = await trace(code, 'total', [[5, 7]]);
    expect(steps.map((s) => [s.line, s.at])).toEqual([
      [2, undefined],
      [3, undefined],
      [4, { xs: [{ name: 'x', index: 0 }] }],
      [3, { xs: [{ name: 'x', index: 0 }] }],
      [4, { xs: [{ name: 'x', index: 1 }] }],
      [3, { xs: [{ name: 'x', index: 1 }] }],
      [5, undefined],
      [5, undefined],
    ]);
  });

  test('xs[i]: the cell i, while i is inside the list; two names on one list', async () => {
    const code = 'def ends(xs):\n    i = 0\n    j = len(xs) - 1\n    return xs[i] + xs[j]\n';
    const steps = await trace(code, 'ends', [[1, 2, 3]]);
    expect(steps.find((s) => s.line === 4 && !('ret' in s))?.at).toEqual({
      xs: [
        { name: 'i', index: 0 },
        { name: 'j', index: 2 },
      ],
    });
    const out = await trace('def f(xs):\n    i = 9\n    return xs[i - 9]\n', 'f', [[4]]);
    expect(out.every((s) => s.at === undefined)).toBe(true);
  });

  test('a word counts too: for ch in s; a nested loop starts again at 0', async () => {
    const steps = await trace(
      'def f(a, s):\n    n = 0\n    for x in a:\n        for ch in s:\n            n = n + 1\n    return n\n',
      'f',
      [[1, 2], 'ab'],
    );
    const inner = steps
      .filter((s) => s.line === 5)
      .map((s) => [s.at?.['a']?.[0]?.index, s.at?.['s']?.[0]?.index]);
    expect(inner).toEqual([
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ]);
  });
});
