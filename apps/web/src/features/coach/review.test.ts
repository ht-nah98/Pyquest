import { describe, expect, test } from 'vitest';
import type { CatalogCourse } from '../../content/courses';
import { exportNotes, reviewGroups, type ReviewNotes } from './review';

const head = (id: string, order: number, extra: Record<string, unknown> = {}) => ({
  id,
  courseId: 'c',
  order,
  title: `Tên ${String(order)}`,
  ...extra,
});
const course = (id: string, title: string, lessons: object[], draft?: boolean) =>
  ({
    id,
    title,
    summary: 's',
    lessonIds: [],
    roadmap: [],
    ...(draft === undefined ? {} : { draft }),
    lessons,
  }) as unknown as CatalogCourse;
const tpl = (id: string, title: string) => ({ id, title, level: 1 as const, code: 'x', hint: 'h' });

describe('🧪 Dạy thử: what is still a draft, in one list', () => {
  test('a draft course lists its lessons; an open course only its draft lessons; hidden lessons are left out', () => {
    const groups = reviewGroups(
      [
        course(
          'vuon',
          'Vườn Code',
          [head('v00', 0), head('v01', 1), head('v02', 2, { hidden: true })],
          true,
        ),
        course('bay', 'Bay Qua Khe', [head('l00', 0), head('l01', 1, { draft: true })]),
      ],
      undefined,
      undefined,
    );
    expect(groups.map((g) => g.title)).toEqual(['Vườn Code', 'Bay Qua Khe']);
    expect(groups[0]?.items.map((i) => [i.id, i.to])).toEqual([
      ['lesson:v00', '/l/v00'],
      ['lesson:v01', '/l/v01'],
    ]);
    expect(groups[1]?.items.map((i) => i.title)).toEqual(['Bài 1 · Tên 1']);
  });

  test('closed maps list their starters; the studio lists its templates; open maps and an open course with no draft list nothing', () => {
    const maps = { open: false, starters: [tpl('khu-vuon', '🌳 Khu vườn nhỏ')] };
    const studio = { templates: [tpl('ngoi-nha', '🏠 Ngôi nhà')] };
    const groups = reviewGroups([course('bay', 'Bay Qua Khe', [head('l00', 0)])], maps, studio);
    expect(groups.map((g) => [g.title, g.items.map((i) => [i.id, i.title, i.to])])).toEqual([
      ['🗺️ Bản đồ phiêu lưu', [['map:khu-vuon', '🌳 Khu vườn nhỏ', '/maps']]],
      ['🎨 Mẫu vẽ', [['template:ngoi-nha', '🏠 Ngôi nhà', '/studio']]],
    ]);
    expect(reviewGroups([], { ...maps, open: true }, undefined)).toEqual([]);
  });

  test('🪜 guides are a group of their own after the templates', () => {
    const studio = { templates: [], guides: [{ id: 'con-meo', title: '🐱 Con mèo' }] };
    expect(
      reviewGroups([], undefined, studio).map((g) => [g.title, g.items.map((i) => i.id)]),
    ).toEqual([['🪜 Vẽ từng bước', ['guide:con-meo']]]);
  });

  test('the notes to send: what was approved, then each note under its group and title', () => {
    const groups = reviewGroups(
      [course('vuon', 'Vườn Code', [head('v00', 0), head('v01', 1), head('v03', 3)], true)],
      { open: false, starters: [tpl('ao-ca', '🏞️ Ao cá')] },
      undefined,
    );
    const notes: ReviewNotes = {
      'lesson:v00': { ok: true, note: '' },
      'lesson:v01': { ok: false, note: '  Câu đố khó quá.  ' },
      'map:ao-ca': { ok: true, note: 'Cho thêm cá.' },
    };
    expect(exportNotes(groups, notes, '03/12/2026')).toBe(
      [
        'Góp ý dạy thử (03/12/2026)',
        '',
        '✅ Đã duyệt:',
        '- Vườn Code · Bài 0 · Tên 0 (lesson:v00)',
        '- 🗺️ Bản đồ phiêu lưu · 🏞️ Ao cá (map:ao-ca)',
        '',
        '📝 Góp ý:',
        '- Vườn Code · Bài 1 · Tên 1 (lesson:v01): Câu đố khó quá.',
        '- 🗺️ Bản đồ phiêu lưu · 🏞️ Ao cá (map:ao-ca): Cho thêm cá.',
      ].join('\n'),
    );
    expect(exportNotes(groups, {}, '03/12/2026')).toBe(
      'Góp ý dạy thử (03/12/2026)\n\nChưa có góp ý nào.',
    );
  });
});
