import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { catalog } from '../../content/catalog';
import { Button } from '../../ui/Button';
import { Panel } from '../../ui/Panel';
import { TopBar } from '../../ui/TopBar';
import { exportNotes, readNotes, REVIEW_KEY, reviewGroups, type ReviewNotes } from './review';

const today = () =>
  new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

/**
 * /coach/review · 🧪 Dạy thử: every draft in one list, each with a link, ✅ Đã duyệt and a note. The marks stay on
 * this device; 📋 copies them as text for the AI, which fixes the content and opens what was approved.
 */
export function CoachReview() {
  const groups = useMemo(
    () => reviewGroups(catalog.courses(), catalog.maps(), catalog.studio()),
    [],
  );
  const [notes, setNotes] = useState<ReviewNotes>(() =>
    readNotes(localStorage.getItem(REVIEW_KEY)),
  );
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => {
    localStorage.setItem(REVIEW_KEY, JSON.stringify(notes));
  }, [notes]);

  const mark = (id: string, patch: Partial<ReviewNotes[string]>) => {
    setNotes((n) => ({ ...n, [id]: { ok: false, note: '', ...n[id], ...patch } }));
  };
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const done = groups.flatMap((g) => g.items).filter((i) => notes[i.id]?.ok === true).length;

  const copy = async () => {
    const text = exportNotes(groups, notes, today());
    setCopied(text);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // No clipboard (plain http on the class network): the text below can be selected by hand.
    }
  };

  return (
    <div className="flex h-dvh flex-col">
      <TopBar title="🧪 Dạy thử" back="/courses" />
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6">
          <Panel className="flex flex-wrap items-center gap-4 p-5">
            <div className="min-w-0 flex-1">
              <h2 className="text-3xl text-brand-deep">Những phần đang chờ anh xem</h2>
              <p className="mt-1 text-lg text-ink-soft">
                Mở thử, đánh dấu ✅ khi ổn, ghi góp ý. Góp ý lưu trên máy này. Xong thì bấm 📋 rồi
                dán cho AI.
              </p>
            </div>
            <span className="font-pixel text-2xl" data-testid="review-count">
              {done}/{total} đã duyệt
            </span>
            <Button
              tone="go"
              className="min-h-14 px-6 text-xl"
              onClick={() => void copy()}
              data-testid="review-copy"
            >
              📋 Chép góp ý
            </Button>
          </Panel>
          {copied !== null && (
            <textarea
              readOnly
              value={copied}
              rows={Math.min(14, copied.split('\n').length + 1)}
              className="w-full rounded-[10px] border-2 border-ink bg-white p-3 text-base"
              data-testid="review-text"
              onFocus={(e) => {
                e.currentTarget.select();
              }}
            />
          )}
          {groups.length === 0 && (
            <p className="py-8 text-center text-xl text-ink-soft" data-testid="review-empty">
              Không còn phần nào đang nháp. 🎉
            </p>
          )}
          {groups.map((g) => (
            <Panel key={g.title} className="p-4" data-testid="review-group">
              <h3 className="mb-2 text-2xl">{g.title}</h3>
              <ul className="flex flex-col gap-2">
                {g.items.map((i) => {
                  const n = notes[i.id];
                  return (
                    <li
                      key={i.id}
                      className={`flex flex-wrap items-center gap-2 rounded-[10px] border-2 p-2 ${n?.ok === true ? 'border-go bg-go/10' : 'border-ink/20 bg-white'}`}
                      data-testid={`review-${i.id}`}
                    >
                      <span className="min-w-48 flex-1 font-display text-lg font-extrabold">
                        {i.title}
                      </span>
                      <Link
                        to={i.to}
                        className="min-h-11 rounded-full border-2 border-ink bg-paper px-4 py-2 font-bold"
                      >
                        Mở
                      </Link>
                      <label className="flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-3">
                        <input
                          type="checkbox"
                          className="size-5"
                          checked={n?.ok === true}
                          onChange={(e) => {
                            mark(i.id, { ok: e.target.checked });
                          }}
                          data-testid="review-ok"
                        />
                        ✅ Đã duyệt
                      </label>
                      <input
                        value={n?.note ?? ''}
                        placeholder="Góp ý…"
                        maxLength={300}
                        onChange={(e) => {
                          mark(i.id, { note: e.target.value });
                        }}
                        aria-label={`Góp ý cho ${i.title}`}
                        className="min-h-11 w-full rounded-[10px] border-2 border-ink/40 px-3 sm:w-80"
                        data-testid="review-note"
                      />
                    </li>
                  );
                })}
              </ul>
            </Panel>
          ))}
        </div>
      </main>
    </div>
  );
}
