/**
 * Time one game step (update + draw + the trip back) in Node's Pyodide, for the heaviest games we have.
 * usage: npx tsx tools/perf/step-bench.ts            (prints ms/step and KB of result per step)
 * Numbers on 03/12/2026, before the performance pass: Hầm Ngọc 3.46 ms, 35.7 KB; map farm 0.82 ms, 2.7 KB.
 */
import { readFileSync } from 'node:fs';
import { PyRunner } from '../../packages/runtime/src/index';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const py = await PyRunner.create();
py.setAssets(
  (
    JSON.parse(read('content/assets/library/manifest.json')) as { assets: { id: string }[] }
  ).assets.map((a) => a.id),
);
const maps = JSON.parse(read('content/maps/maps.json')) as { starters: { code: string }[] };
const games: [string, string, { width: number; height: number }][] = [
  [
    'Hầm Ngọc sample',
    read('content/courses/ham-ngoc/sample-game/main.py'),
    { width: 1600, height: 900 },
  ],
  [
    'Bay Qua Khe sample',
    read('content/courses/bay-qua-khe/sample-game/main.py'),
    { width: 400, height: 600 },
  ],
  ['map farm starter', maps.starters[2]?.code ?? '', { width: 600, height: 600 }],
];
const STEPS = 600;
for (const [name, code, stage] of games) {
  const start = await py.startGame({ 'main.py': code }, 'main.py', { seed: 1, stage });
  if (start.error !== undefined) {
    console.log(`${name}: start error ${start.error.raw}`);
    continue;
  }
  let bytes = 0;
  const t0 = performance.now();
  for (let i = 0; i < STEPS; i++) {
    const r = py.step({
      keys: i % 2 === 0 ? [] : ['right'],
      tapped: i % 30 === 0,
      clicked: i % 20 === 0,
      pointer: { x: stage.width / 2, y: stage.height / 2 },
    });
    bytes += JSON.stringify(r).length;
    if (r.error !== undefined) {
      console.log(`${name}: step ${String(i)} error ${r.error.raw}`);
      break;
    }
  }
  const ms = (performance.now() - t0) / STEPS;
  console.log(
    `${name}: ${ms.toFixed(2)} ms/step, ${(bytes / STEPS / 1024).toFixed(1)} KB result/step`,
  );
}
