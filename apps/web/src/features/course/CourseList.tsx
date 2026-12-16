import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useSession } from '../../app/session';
import { seesCourse } from '../../content/access';
import { catalog } from '../../content/catalog';
import { TopBar } from '../../ui/TopBar';
import { DraftTag } from '../../ui/DraftTag';
import { Panel } from '../../ui/Panel';
import { drawingsOf, MAP_SHELF } from '../studio/drawings';

/** Every course on the platform. A new course is a new folder in content/courses/ (spec §2). */
export function CourseList() {
  const { profile, isCloud, store } = useSession();
  const [drawings, setDrawings] = useState<number | null>(null);
  const [mapCount, setMapCount] = useState<number | null>(null);
  /** 🗺️ shown to children only once the coach opened it (maps.json "open"). */
  const maps = catalog.maps();
  useEffect(() => {
    if (profile !== null)
      void store.allLessonStates(profile.id).then((m) => {
        setDrawings(drawingsOf(m).length);
        setMapCount(drawingsOf(m, MAP_SHELF).length);
      });
  }, [store, profile]);
  // Fetched while the child looks at the list, so a course opens at once. Entering it tries again if this fails.
  const role = profile?.role ?? 'student';
  useEffect(() => {
    for (const c of catalog.courses())
      if (seesCourse(c, role)) catalog.load(c.id).catch(() => undefined);
  }, [role]);
  return (
    <>
      <TopBar title="Các khóa học" />
      <main className="mx-auto grid max-w-5xl gap-4 px-4 py-6 sm:grid-cols-2">
        {isCloud && profile?.role === 'coach' && (
          <Link to="/coach" data-testid="to-coach">
            <Panel className="h-full border-dashed bg-brand-soft p-5 hover:bg-sun/30">
              <h2 className="text-3xl text-brand-deep">👥 Lớp của tôi</h2>
              <p className="mt-2 text-ink-soft">
                Tiến độ từng bé, xem code, thêm bé, xem và đổi mật khẩu.
              </p>
            </Panel>
          </Link>
        )}
        {profile?.role === 'coach' && (
          <Link to="/coach/review" data-testid="to-review">
            <Panel className="h-full border-dashed bg-sun/15 p-5 hover:bg-sun/30">
              <h2 className="text-3xl text-brand-deep">🧪 Dạy thử</h2>
              <p className="mt-2 text-ink-soft">
                Mọi phần đang nháp: mở thử, đánh dấu đã duyệt, ghi góp ý gửi AI.
              </p>
            </Panel>
          </Link>
        )}
        {catalog
          .courses()
          .filter((c) => seesCourse(c, role))
          .map((c) => (
            <Link key={c.id} to={`/c/${c.id}`} data-testid={`course-${c.id}`}>
              <Panel className="h-full p-5 hover:bg-brand-soft">
                <h2 className="text-3xl text-brand-deep">{c.title}</h2>
                <p className="mt-2 text-ink-soft">{c.summary}</p>
                {c.draft === true && <DraftTag className="mt-2" />}
                <p className="mt-3 font-pixel text-2xl">{c.lessons.length} bài</p>
              </Panel>
            </Link>
          ))}
        {catalog.studio() !== undefined && (
          <Link to="/studio" data-testid="to-studio">
            <Panel className="h-full bg-sun/25 p-5 hover:bg-sun/50">
              <h2 className="text-3xl text-brand-deep">🎨 Xưởng vẽ</h2>
              <p className="mt-2 text-ink-soft">
                Vẽ tự do bằng code: hình tròn, đường thẳng, tam giác… Lưu nhiều tranh, tải về máy.
              </p>
              <p className="mt-3 font-pixel text-2xl" data-testid="studio-count">
                {drawings === null ? '' : `${String(drawings)} tranh`}
              </p>
            </Panel>
          </Link>
        )}
        {maps !== undefined && (maps.open || role === 'coach') && (
          <Link to="/maps" data-testid="to-maps">
            <Panel className="h-full bg-go/15 p-5 hover:bg-go/30">
              <h2 className="text-3xl text-brand-deep">🗺️ Bản đồ phiêu lưu</h2>
              <p className="mt-2 text-ink-soft">
                Viết bản đồ bằng chữ: cỏ, đường, ao, cây… rồi cho nhân vật đi khắp nơi.
              </p>
              {!maps.open && <DraftTag className="mt-2" />}
              <p className="mt-3 font-pixel text-2xl" data-testid="maps-count">
                {mapCount === null ? '' : `${String(mapCount)} bản đồ`}
              </p>
            </Panel>
          </Link>
        )}
      </main>
    </>
  );
}
