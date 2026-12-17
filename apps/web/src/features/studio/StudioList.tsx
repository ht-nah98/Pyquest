import type { StudioGuide, StudioTemplate } from '@pyquest/content-schema';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useSession } from '../../app/session';
import { Button } from '../../ui/Button';
import { Panel } from '../../ui/Panel';
import { TopBar } from '../../ui/TopBar';
import {
  cleanTitle,
  createDrawing,
  deleteDrawing,
  drawingsOf,
  MAX_TITLE,
  renameDrawing,
  type Drawing,
} from './drawings';
import { TemplatePicker } from './TemplatePicker';
import { thumbCode, workshopOf, type Workshop } from './workshop';

/** What the list says, per workshop: the child's words for a drawing or a map. */
const WORDS = {
  studio: {
    heading: 'Vẽ gì cũng được!',
    blurb: 'Vẽ bằng khối hoặc gõ code, lưu thành nhiều tranh, tải tranh về máy.',
    noun: 'tranh',
    icon: '🖼️',
    open: 'Mở tranh',
    empty:
      'Chưa có tranh nào. Bấm ✏️ Vẽ sáng tạo, 🪜 Vẽ từng bước hoặc 📐 Vẽ theo mẫu để bắt đầu nhé!',
    full: (n: number) => `Em đã có ${String(n)} tranh rồi. Xóa bớt tranh cũ để vẽ tranh mới nhé.`,
    pick: 'Chọn một tranh mẫu. Tranh mẫu hiện mờ trên sân, em vẽ đè lên cho giống nhé!',
    guide: 'Chọn một tranh. Em sẽ học cách nhìn tranh thành hình khối, rồi vẽ từng bước một.',
  },
  maps: {
    heading: 'Dựng bản đồ, cho nhân vật đi!',
    blurb: 'Viết bản đồ bằng chữ, bấm ▶ rồi dùng phím mũi tên để đi khắp nơi.',
    noun: 'bản đồ',
    icon: '🗺️',
    open: 'Mở bản đồ',
    empty: 'Chưa có bản đồ nào. Bấm ➕ Bản đồ mới để bắt đầu nhé!',
    full: (n: number) =>
      `Em đã có ${String(n)} bản đồ rồi. Xóa bớt bản đồ cũ để làm bản đồ mới nhé.`,
    pick: 'Chọn một bản đồ mẫu. Bấm ▶ chơi thử trước, rồi sửa chữ để làm bản đồ của em!',
    guide: '',
  },
};

const when = (ms: number) =>
  new Date(ms).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

/**
 * 🎨 Xưởng vẽ (spec 2026-11-23 §6) or 🗺️ Bản đồ phiêu lưu (spec 2026-12-03 §5.3): the child's drawings or maps.
 * New, open, rename, delete.
 */
export function StudioList({ kind = 'studio' }: { kind?: Workshop['kind'] }) {
  const { profile } = useSession();
  const workshop = workshopOf(kind);
  if (workshop === undefined || (!workshop.open && profile?.role !== 'coach'))
    return (
      <div className="flex h-dvh flex-col">
        <TopBar title={workshop?.title ?? ''} back="/courses" />
        <p className="p-8 text-xl" data-testid="workshop-closed">
          Phần này chưa mở. <Link to="/courses">Về trang chính</Link>
        </p>
      </div>
    );
  return <WorkList key={kind} workshop={workshop} />;
}

function WorkList({ workshop }: { workshop: Workshop }) {
  const { store, profile } = useSession();
  const navigate = useNavigate();
  const [drawings, setDrawings] = useState<Drawing[] | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; title: string } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  /** Which picker is open: 📐 templates (or 🗺️ starters) or 🪜 guides. */
  const [picking, setPicking] = useState<'trace' | 'guide' | null>(null);
  const profileId = profile?.id;
  const { shelf, base } = workshop;
  const words = WORDS[workshop.kind];
  /** 🪜 a draft guide is the coach's until they have tried it. */
  const guides = workshop.guides.filter((g) => g.draft !== true || profile?.role === 'coach');

  const reload = async () => {
    if (profileId === undefined) return;
    setDrawings(drawingsOf(await store.allLessonStates(profileId), shelf));
  };

  // Load again when the store changes (cloud sign-in swaps it).
  useEffect(() => {
    if (profileId === undefined) return;
    void store.allLessonStates(profileId).then((m) => {
      setDrawings(drawingsOf(m, shelf));
    });
  }, [store, profileId, shelf]);

  const full = drawings !== null && drawings.length >= shelf.max;
  /** 📐 traces a template; 🗺️ copies a starter. */
  const picks = workshop.starters.length > 0 ? workshop.starters : workshop.traces;

  /** ✏️ a free drawing, 📐 one that traces a template, or 🗺️ a map that starts as a copy of a starter. */
  const create = async (template?: StudioTemplate) => {
    if (profileId === undefined) return;
    const copied = template !== undefined && workshop.starters.includes(template);
    const code = copied ? template.code : (workshop.freeStarter ?? '');
    const id = await createDrawing(
      store,
      profileId,
      code,
      Date.now(),
      template === undefined ? undefined : { id: template.id, title: template.title },
      shelf,
    );
    if (id === null) {
      setMsg(words.full(shelf.max));
      return;
    }
    void navigate(`${base}/${id}`);
  };

  /** 🪜 a new drawing that follows a guide, starting from the guide's own start. */
  const follow = async (g: StudioGuide) => {
    if (profileId === undefined) return;
    const id = await createDrawing(store, profileId, g.start, Date.now(), {
      id: g.id,
      title: g.title,
      guide: true,
    });
    if (id === null) {
      setMsg(words.full(shelf.max));
      return;
    }
    void navigate(`${base}/${id}`);
  };

  const saveName = async () => {
    if (renaming === null || profileId === undefined) return;
    await renameDrawing(store, profileId, renaming.id, renaming.title, Date.now(), shelf);
    setRenaming(null);
    await reload();
  };

  const remove = async (d: Drawing) => {
    if (profileId === undefined) return;
    if (!window.confirm(`Xóa ${words.noun} "${d.title}"? Xóa rồi thì không lấy lại được.`)) return;
    await deleteDrawing(store, profileId, d.id, Date.now(), shelf);
    setMsg(null);
    await reload();
  };

  return (
    <div className="flex h-dvh flex-col">
      <TopBar title={workshop.title} back="/courses" />
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6">
          <Panel className="flex flex-wrap items-center gap-4 p-5">
            <div className="min-w-0 flex-1">
              <h2 className="text-3xl text-brand-deep">{words.heading}</h2>
              <p className="mt-1 text-lg text-ink-soft">{words.blurb}</p>
            </div>
            <span className="font-pixel text-2xl" data-testid="drawing-count">
              {drawings?.length ?? 0}/{shelf.max} {words.noun}
            </span>
            <div className="flex flex-wrap gap-2">
              {workshop.guide !== undefined && (
                <Link to={workshop.guide} data-testid="maps-guide">
                  <Button tone="sun" className="min-h-14 px-6 text-2xl">
                    📖 Học cách vẽ bản đồ
                  </Button>
                </Link>
              )}
              {workshop.freeStarter !== null && (
                <Button
                  tone="go"
                  className="min-h-14 px-6 text-2xl"
                  onClick={() => void create()}
                  disabled={drawings === null || full}
                  data-testid="new-drawing"
                >
                  ✏️ Vẽ sáng tạo
                </Button>
              )}
              {guides.length > 0 && (
                <Button
                  tone="brand"
                  className="min-h-14 px-6 text-2xl"
                  onClick={() => {
                    setPicking((p) => (p === 'guide' ? null : 'guide'));
                  }}
                  disabled={drawings === null || full}
                  aria-expanded={picking === 'guide'}
                  data-testid="guide-mode"
                >
                  🪜 Vẽ từng bước
                </Button>
              )}
              {picks.length > 0 && (
                <Button
                  tone={workshop.freeStarter === null ? 'go' : 'sun'}
                  className="min-h-14 px-6 text-2xl"
                  onClick={() => {
                    setPicking((p) => (p === 'trace' ? null : 'trace'));
                  }}
                  disabled={drawings === null || full}
                  aria-expanded={picking === 'trace'}
                  data-testid={workshop.kind === 'maps' ? 'new-map' : 'trace-mode'}
                >
                  {workshop.kind === 'maps' ? '➕ Bản đồ mới' : '📐 Vẽ theo mẫu'}
                </Button>
              )}
            </div>
          </Panel>
          {picking === 'guide' && (
            <Panel className="p-5">
              <TemplatePicker
                templates={guides.map((g) => ({
                  id: g.id,
                  title: g.title,
                  level: g.level,
                  code: g.steps[g.steps.length - 1]?.code ?? g.start,
                  idea: g.idea,
                  ...(g.draft === true ? { draft: true } : {}),
                }))}
                stage={workshop.stage}
                intro={words.guide}
                testPrefix="guide"
                onPick={(t) => {
                  const g = guides.find((x) => x.id === t.id);
                  if (g !== undefined) void follow(g);
                }}
                disabled={drawings === null || full}
              />
            </Panel>
          )}
          {picking === 'trace' && (
            <Panel className="p-5">
              <TemplatePicker
                templates={picks}
                stage={workshop.stage}
                intro={words.pick}
                thumb={thumbCode}
                onPick={(t) => void create(t)}
                disabled={drawings === null || full}
              />
            </Panel>
          )}
          {(msg !== null || full) && (
            <p className="rounded-[8px] bg-sun/40 px-3 py-2" role="status" data-testid="studio-msg">
              {msg ?? words.full(shelf.max)}
            </p>
          )}
          {drawings !== null && drawings.length === 0 && (
            <p className="py-8 text-center text-xl text-ink-soft" data-testid="no-drawings">
              {words.empty}
            </p>
          )}
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {drawings?.map((d) => (
              <li key={d.id} data-testid={`drawing-${d.id}`}>
                <Panel className="flex h-full flex-col gap-3 p-4">
                  {renaming?.id === d.id ? (
                    <form
                      className="flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void saveName();
                      }}
                    >
                      <input
                        value={renaming.title}
                        maxLength={MAX_TITLE}
                        onChange={(e) => {
                          setRenaming({ id: d.id, title: e.target.value });
                        }}
                        aria-label="Tên mới của tranh"
                        className="min-h-11 min-w-0 flex-1 rounded-[10px] border-2 border-ink bg-white px-3 text-lg"
                        data-testid="rename-input"
                        autoFocus
                      />
                      <Button tone="go" type="submit" data-testid="rename-save">
                        Lưu
                      </Button>
                    </form>
                  ) : (
                    <Link
                      to={`${base}/${d.id}`}
                      className="font-display text-2xl font-extrabold text-brand-deep hover:underline"
                      data-testid="open-drawing"
                    >
                      {d.guide === undefined ? words.icon : '🪜'} {d.title}
                    </Link>
                  )}
                  <p className="text-sm text-ink-soft">Sửa lần cuối: {when(d.changedAt)}</p>
                  <div className="mt-auto flex flex-wrap gap-2">
                    <Link to={`${base}/${d.id}`} className="flex-1">
                      <Button tone="brand" className="w-full">
                        {words.open}
                      </Button>
                    </Link>
                    <Button
                      title="Đổi tên"
                      onClick={() => {
                        setRenaming(
                          renaming?.id === d.id ? null : { id: d.id, title: cleanTitle(d.title) },
                        );
                      }}
                      data-testid="rename"
                    >
                      ✏️
                    </Button>
                    <Button
                      title={`Xóa ${words.noun}`}
                      tone="oops"
                      onClick={() => void remove(d)}
                      data-testid="delete"
                    >
                      🗑️
                    </Button>
                  </div>
                </Panel>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
}
