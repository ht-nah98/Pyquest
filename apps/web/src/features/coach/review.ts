import type { StudioTemplate } from '@pyquest/content-schema';
import type { CatalogCourse } from '../../content/courses';

/** One thing the coach reads or tries before children see it. */
export type ReviewItem = { id: string; title: string; to: string };
export type ReviewGroup = { title: string; items: ReviewItem[] };
/** The coach's marks, kept on this device: approved, and a note for the AI to act on. */
export type ReviewNotes = Record<string, { ok: boolean; note: string }>;

export const REVIEW_KEY = 'pq-review-notes';

/**
 * 🧪 Dạy thử: everything still waiting for the coach (AGENTS.md §9.5, §9.7): the lessons of a draft course, draft
 * lessons of an open course, 🗺️ map starters while the card is closed, 🎨 drawing templates. Hidden lessons have no
 * page yet and are left out.
 */
export function reviewGroups(
  courses: readonly CatalogCourse[],
  maps: { open: boolean; starters: readonly StudioTemplate[] } | undefined,
  studio:
    | { templates: readonly StudioTemplate[]; guides?: readonly { id: string; title: string }[] }
    | undefined,
): ReviewGroup[] {
  const groups: ReviewGroup[] = [];
  for (const c of courses) {
    const items = c.lessons
      .filter((l) => l.hidden !== true && (c.draft === true || l.draft === true))
      .map((l) => ({
        id: `lesson:${l.id}`,
        title: `Bài ${String(l.order)} · ${l.title}`,
        to: `/l/${l.id}`,
      }));
    if (items.length > 0) groups.push({ title: c.title, items });
  }
  if (maps !== undefined && !maps.open && maps.starters.length > 0)
    groups.push({
      title: '🗺️ Bản đồ phiêu lưu',
      items: maps.starters.map((s) => ({ id: `map:${s.id}`, title: s.title, to: '/maps' })),
    });
  if (studio !== undefined && studio.templates.length > 0)
    groups.push({
      title: '🎨 Mẫu vẽ',
      items: studio.templates.map((t) => ({
        id: `template:${t.id}`,
        title: t.title,
        to: '/studio',
      })),
    });
  if (studio?.guides !== undefined && studio.guides.length > 0)
    groups.push({
      title: '🪜 Vẽ từng bước',
      items: studio.guides.map((g) => ({ id: `guide:${g.id}`, title: g.title, to: '/studio' })),
    });
  return groups;
}

/** The text the coach copies and sends to the AI: what was approved, then every note, each with its id. */
export function exportNotes(
  groups: readonly ReviewGroup[],
  notes: ReviewNotes,
  date: string,
): string {
  const all = groups.flatMap((g) =>
    g.items.map((i) => ({ ...i, name: `${g.title} · ${i.title} (${i.id})` })),
  );
  const ok = all.filter((i) => notes[i.id]?.ok === true).map((i) => `- ${i.name}`);
  const said = all
    .map((i) => ({ i, note: notes[i.id]?.note.trim() ?? '' }))
    .filter(({ note }) => note !== '')
    .map(({ i, note }) => `- ${i.name}: ${note}`);
  const head = `Góp ý dạy thử (${date})`;
  if (ok.length === 0 && said.length === 0) return `${head}\n\nChưa có góp ý nào.`;
  const parts = [head];
  if (ok.length > 0) parts.push('', '✅ Đã duyệt:', ...ok);
  if (said.length > 0) parts.push('', '📝 Góp ý:', ...said);
  return parts.join('\n');
}

/** Reads the coach's marks; anything unreadable counts as none. */
export function readNotes(raw: string | null): ReviewNotes {
  if (raw === null) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? (parsed as ReviewNotes) : {};
  } catch {
    return {};
  }
}
