import type { StudioGuide, StudioTemplate } from '@pyquest/content-schema';
import type { DrawEvent, RunResult } from '@pyquest/runtime';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { brokenRun } from '../../runtime/broken';
import { python } from '../../runtime/client';
import { ArrowPad } from '../../stage/ArrowPad';
import { preloadSprites } from '../../stage/render';
import { uiSound, unlock } from '../../stage/sound';
import { isShape } from '../../stage/parts';
import { Stage, type StageHandle } from '../../stage/Stage';
import { useGameKeys } from '../../stage/useGameKeys';
import { useGameLoop } from '../../stage/useGameLoop';
import { changeTime, type LessonState, type StudioMeta } from '../../storage/store';
import { Button } from '../../ui/Button';
import { TopBar } from '../../ui/TopBar';
import { EditorPanes, type EditorPanesHandle } from '../code/EditorPanes';
import { RunButton } from '../code/RunButton';
import { ErrorBubble } from '../code/RunPanel';
import { useLessonState } from '../lesson/useLessonState';
import { Challenges } from './Challenges';
import { clampStep, modelCode, stageOf } from './guide';
import { GuideCard, type GuideView } from './GuideCard';
import { SHAPE_OF } from './tool';
import { cleanTitle, liveDrawing, MAIN, MAX_TITLE, pngName, rowOf } from './drawings';
import { likeness } from './likeness';
import { renderPicture } from './renderPicture';
import { isGameCode, workshopOf, type Workshop } from './workshop';

/** 📐 In place of 💡 Thử thách: the template's name and, on demand, its hint. */
function TemplateHint({ template }: { template: StudioTemplate }) {
  const [open, setOpen] = useState(false);
  return (
    <section
      className="flex shrink-0 flex-col gap-2 rounded-[12px] border-2 border-ink bg-paper p-2"
      data-testid="template-card"
    >
      <h3 className="font-display text-lg">
        📐 Vẽ theo mẫu: {template.title} {'⭐'.repeat(template.level)}
      </h3>
      {open ? (
        <p className="rounded-[8px] bg-sun/40 px-2 py-1 text-[15px]" data-testid="template-hint">
          💡 {template.hint}
        </p>
      ) : (
        <button
          type="button"
          className="min-h-11 self-start rounded-full border-2 border-ink bg-sun px-3 text-[15px] font-bold"
          onClick={() => {
            setOpen(true);
          }}
          data-testid="template-show-hint"
        >
          💡 Gợi ý
        </button>
      )}
    </section>
  );
}

/** A short cheer under "Giống mẫu N%" (spec 2026-11-26 §5.2). */
export function cheer(score: number): string {
  if (score >= 90) return '🎉 Giống y như mẫu!';
  if (score >= 60) return 'Gần giống rồi, chỉnh thêm chút nữa!';
  return 'Nhìn mẫu mờ và vẽ tiếp nhé.';
}

/**
 * /studio/:drawingId or /maps/:drawingId: one drawing or map, blocks | Python | ▶ and the 600 × 600 stage. No goals,
 * no grading. Code with def update() plays as a game.
 */
export function StudioEditor({ kind = 'studio' }: { kind?: Workshop['kind'] }) {
  const { drawingId = '' } = useParams();
  const workshop = workshopOf(kind);
  if (workshop === undefined) return null;
  // Keyed on the id: a new drawing in the URL gets a fresh state hook, never the last drawing's code.
  return <StudioDrawing key={`${kind}/${drawingId}`} drawingId={drawingId} workshop={workshop} />;
}

function StudioDrawing({ drawingId, workshop }: { drawingId: string; workshop: Workshop }) {
  const { state, update, flush } = useLessonState(rowOf(drawingId, workshop.shelf));
  if (state === null) return null;
  const live = liveDrawing(state);
  if (live?.studio === undefined)
    return (
      <div className="flex h-dvh flex-col">
        <TopBar title={workshop.title} back={workshop.base} />
        <p className="p-8 text-xl" data-testid="drawing-missing">
          Không tìm thấy {workshop.kind === 'maps' ? 'bản đồ' : 'tranh'} này.{' '}
          <Link to={workshop.base}>Quay lại</Link>
        </p>
      </div>
    );
  return (
    <DrawingEditor
      workshop={workshop}
      state={live}
      meta={live.studio}
      update={update}
      flush={flush}
    />
  );
}

type Update = ReturnType<typeof useLessonState>['update'];

/** The drawing's meta with a new change time (and maybe a new name). */
const touched = (s: LessonState, patch: Partial<StudioMeta> = {}): Partial<LessonState> =>
  s.studio === undefined
    ? {}
    : { studio: { ...s.studio, ...patch, changedAt: changeTime(s.studio.changedAt) } };

function DrawingEditor({
  workshop,
  state,
  meta,
  update,
  flush,
}: {
  workshop: Workshop;
  state: LessonState;
  meta: StudioMeta;
  update: Update;
  flush: () => void;
}) {
  const panes = useRef<EditorPanesHandle>(null);
  const stage = useRef<StageHandle>(null);
  const size = workshop.stage;
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [title, setTitle] = useState(meta.title);
  const files = state.files;
  const filesRef = useRef(files);
  useEffect(() => {
    filesRef.current = files;
  });
  /** The code of the picture now on the stage, so ⬇️ never saves an old picture. */
  const ranFiles = useRef<string | null>(null);
  /** 📐 the template this drawing traces; a template gone from studio.json makes it a free drawing. */
  const template: StudioTemplate | undefined =
    meta.template === undefined ? undefined : workshop.traces.find((t) => t.id === meta.template);
  /** 🪜 the guide this drawing follows; a guide gone from studio.json makes it a free drawing. */
  const guide: StudioGuide | undefined =
    meta.guide === undefined ? undefined : workshop.guides.find((g) => g.id === meta.guide);
  const [place, setPlace] = useState(guide === undefined ? 0 : clampStep(guide, meta.step));
  /** 🖼️ Ảnh gốc or 🧩 Hướng dẫn on the stage: the look step opens on the picture itself, the other steps on the guide. */
  const [view, setView] = useState<GuideView>(
    guide !== undefined && stageOf(guide, clampStep(guide, meta.step)).kind === 'look'
      ? 'original'
      : 'guide',
  );
  /** 🧰 the command whose values the stage marks; null when Cách dùng is closed. */
  const [tool, setTool] = useState<string | null>(null);
  const [ghostOn, setGhostOn] = useState(template !== undefined || guide !== undefined);
  /** The last score, with the 🪜 place it was made for (a score never shows on another step). */
  const [score, setScore] = useState<{ value: number; place: number } | null>(null);
  const modelRuns = useRef(new Map<string, Promise<readonly DrawEvent[]>>());
  /** A model picture (📐 template, 🪜 step), each code run once. */
  const runModel = (code: string): Promise<readonly DrawEvent[]> => {
    const known = modelRuns.current.get(code);
    if (known !== undefined) return known;
    const run = python
      .run({ [MAIN]: code }, MAIN, { stage: size })
      .then((r) => r.events)
      .catch((e: unknown) => {
        // Python was stopped or broke mid-run: try again next time instead of keeping the failure.
        modelRuns.current.delete(code);
        throw e;
      });
    modelRuns.current.set(code, run);
    return run;
  };
  /** The picture ▶ is compared with: the template, or the 🪜 step's model; null when there is none. */
  const modelFor = (at: number): string | null => {
    if (template !== undefined) return template.code;
    if (guide === undefined || stageOf(guide, at).kind !== 'step') return null;
    return modelCode(guide, at).now;
  };
  const modelEvents = (): Promise<readonly DrawEvent[]> =>
    template === undefined ? Promise.resolve([]) : runModel(template.code);

  /** 🪜 move to another step; the drawing remembers it. */
  const goTo = (to: number) => {
    if (guide === undefined) return;
    const next = clampStep(guide, to);
    setPlace(next);
    setTool(null);
    setView(stageOf(guide, next).kind === 'look' ? 'original' : 'guide');
    update((s) => touched(s, { step: next }));
  };

  useEffect(() => {
    void python.warmUp().catch(() => undefined);
  }, []);

  // 📐 the template shows faintly from the start; 👀 hides or shows it again.
  useEffect(() => {
    if (template === undefined) return;
    let live = true;
    if (!ghostOn) {
      stage.current?.ghost(null);
      return;
    }
    void modelEvents()
      .then((events) => {
        if (live) stage.current?.ghost(events);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
    // modelEvents is stable for this drawing (one template, one stage).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ghostOn, template]);

  // 🪜 the model in parts: every shape named on the look step, this step's shapes outlined, nothing at the end.
  useEffect(() => {
    if (guide === undefined) return;
    const p = stageOf(guide, place);
    let live = true;
    if (view === 'original') {
      void Promise.all([runModel(modelCode(guide, 0).now), preloadSprites()])
        .then(([events]) => {
          if (live) stage.current?.parts({ events, from: 0, labels: false, original: true });
        })
        .catch(() => undefined);
      return () => {
        live = false;
      };
    }
    if (!ghostOn || p.kind === 'finale') {
      stage.current?.parts(null);
      return;
    }
    const { now, before } = modelCode(guide, place);
    void Promise.all([runModel(now), runModel(before), preloadSprites()])
      .then(([events, done]) => {
        if (!live) return;
        stage.current?.parts({
          events,
          from: p.kind === 'look' ? 0 : done.filter(isShape).length,
          labels: p.kind === 'look',
          ...(tool === null || SHAPE_OF[tool] === undefined ? {} : { mark: SHAPE_OF[tool] }),
        });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
    // runModel is stable for this drawing (one stage); the guide never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ghostOn, guide, place, tool, view]);

  const saveCode = useCallback(
    (file: string, text: string) => {
      update((s) => ({ files: { ...s.files, [file]: text }, ...touched(s) }));
    },
    [update],
  );
  const saveWorkspace = useCallback(
    (ws: object) => {
      update({ workspace: ws });
    },
    [update],
  );

  const rename = (text: string) => {
    setTitle(text);
    update((s) => touched(s, { title: cleanTitle(text, s.studio?.title) }));
  };

  /** Bumped by every run, stop and unmount: the answer of an older run must not end the newer one. */
  const runToken = useRef(0);
  useEffect(
    () => () => {
      runToken.current++;
    },
    [],
  );

  /** Python starts again (■ Dừng, a crash): a parse it was working on is lost, so read the code once more. */
  const rewarm = () => {
    void python
      .warmUp()
      .then(() => {
        panes.current?.reparse();
      })
      .catch(() => undefined);
  };

  const run = async () => {
    const mine = ++runToken.current;
    unlock(); // browsers let sound start only from a click
    flush();
    setRunning(true);
    stage.current?.highlight(null);
    try {
      const ran = filesRef.current;
      const r = await python.run(ran, MAIN, { stage: size });
      ranFiles.current = JSON.stringify(ran);
      setResult(r);
      panes.current?.highlight(r.error?.line ?? null, 'error');
      await stage.current?.replay(r.events);
      if (r.error !== undefined) uiSound('oops');
      const at = place;
      const code = modelFor(at);
      if (code !== null && mine === runToken.current) {
        // The score is extra: if the model cannot run now, the child's run is still fine.
        const model = await Promise.all([runModel(code), preloadSprites()]).then(
          ([events]) => events,
          () => null,
        );
        if (model !== null && mine === runToken.current)
          setScore({
            value: likeness(renderPicture(r.events, size), renderPicture(model, size)),
            place: at,
          });
      }
    } catch (e) {
      // Not ■ Dừng (that bumps the token): Python broke.
      if (mine === runToken.current) {
        setResult(brokenRun(e));
        rewarm();
      }
    } finally {
      if (mine === runToken.current) setRunning(false);
    }
  };

  /** ▶ on code with def update(): the game keeps playing until ■ or an error (like the lessons' games). */
  const [playing, setPlaying] = useState(false);
  const loop = useGameLoop(stage, (r) => {
    if (r.error === undefined && !r.stoppedByLimit) return;
    setResult(r);
    panes.current?.highlight(r.error?.line ?? null, 'error');
    if (r.error !== undefined) uiSound('oops');
    setPlaying(false);
    setRunning(false);
  });
  useGameKeys(playing, loop.press);

  const play = async () => {
    unlock();
    flush();
    stage.current?.highlight(null);
    setResult(null);
    panes.current?.highlight(null, 'error');
    const ran = filesRef.current;
    ranFiles.current = JSON.stringify(ran);
    setRunning(true);
    setPlaying(true);
    // Arrows typed into the code editor are the editor's: start with the focus off it.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    await loop.start(ran, MAIN, size);
  };

  const stop = () => {
    runToken.current++;
    loop.stop();
    setPlaying(false);
    stage.current?.clear();
    setRunning(false);
    // Only kill the worker when Python is really busy.
    if (python.hasPending) {
      python.stop();
      rewarm();
    }
  };

  /** ⬇️ Tải tranh: the picture at 600 × 600; runs the code first when the stage does not show it yet. */
  const download = async () => {
    const stale = ranFiles.current !== JSON.stringify(filesRef.current);
    // A game keeps playing: save the frame on screen.
    if (!playing && (stale || stage.current?.picture() === null)) await run();
    const url = stage.current?.picture();
    if (url === null || url === undefined) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = pngName(cleanTitle(title, meta.title));
    a.click();
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden" data-testid="studio-screen">
      <TopBar
        title={workshop.title}
        back={workshop.base}
        right={
          <label className="flex min-w-0 items-center gap-1">
            <span aria-hidden>✏️</span>
            <input
              value={title}
              maxLength={MAX_TITLE}
              onChange={(e) => {
                rename(e.target.value);
              }}
              onBlur={() => {
                setTitle(cleanTitle(title, meta.title));
              }}
              aria-label={workshop.kind === 'maps' ? 'Tên bản đồ' : 'Tên tranh'}
              className="min-h-11 w-72 rounded-[10px] border-2 border-white/60 bg-white/15 px-3 text-lg text-white max-[1279px]:w-52"
              data-testid="drawing-title"
            />
          </label>
        }
      />
      <div className="flex min-h-0 flex-1 gap-2 p-2">
        <EditorPanes
          ref={panes}
          toolbox={workshop.toolbox}
          files={files}
          main={MAIN}
          workspace={state.workspace}
          onCode={saveCode}
          onWorkspace={saveWorkspace}
          library={{ upto: 'studio', stage: size }}
          pictures={{ groups: workshop.pictureGroups, stage: size }}
        />
        <aside className="flex min-h-0 w-[32%] min-w-[340px] shrink-0 flex-col gap-2 max-[1279px]:w-[300px] max-[1279px]:min-w-0">
          <div className="flex gap-2">
            <RunButton
              running={running}
              onRun={() => void (isGameCode(filesRef.current[MAIN] ?? '') ? play() : run())}
              onStop={stop}
            />
            <Button
              tone="sun"
              title="Tải tranh về máy (ảnh PNG)"
              onClick={() => void download()}
              disabled={running && !playing}
              data-testid="download"
            >
              ⬇️ Tải tranh
            </Button>
            {(template !== undefined ||
              (guide !== undefined && stageOf(guide, place).kind !== 'finale')) && (
              <Button
                title="Hiện mờ tranh mẫu để vẽ theo"
                onClick={() => {
                  setGhostOn((on) => !on);
                }}
                aria-pressed={ghostOn}
                className={ghostOn ? 'bg-sun' : ''}
                data-testid="ghost-toggle"
              >
                👀 Mẫu
              </Button>
            )}
          </div>
          <div
            className="relative min-h-[45%] flex-1 touch-none max-[1279px]:aspect-square max-[1279px]:min-h-0 max-[1279px]:flex-none"
            {...loop.pointer}
          >
            <Stage ref={stage} className="h-full" size={size} coords />
          </div>
          {playing && <ArrowPad press={loop.press} />}
          {template !== undefined && score !== null && (
            <p
              className="rounded-[10px] border-2 border-ink bg-paper px-3 py-1 text-lg"
              role="status"
              data-testid="likeness"
            >
              <b className="font-display">Giống mẫu {score.value}%</b> · {cheer(score.value)}
            </p>
          )}
          <ErrorBubble result={result} />
          {guide !== undefined ? (
            <GuideCard
              guide={guide}
              place={place}
              score={score?.place === place ? score.value : null}
              onGo={goTo}
              onTool={setTool}
              view={view}
              onView={setView}
            />
          ) : template === undefined ? (
            <Challenges challenges={workshop.challenges} />
          ) : (
            <TemplateHint template={template} />
          )}
        </aside>
      </div>
    </div>
  );
}
