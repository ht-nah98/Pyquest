import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { cleanPassword, isPassword } from '../../cloud/password';
import { catalog } from '../../content/catalog';
import type { LessonState } from '../../storage/store';
import { Button } from '../../ui/Button';
import { DraftTag } from '../../ui/DraftTag';
import { Panel } from '../../ui/Panel';
import { TopBar } from '../../ui/TopBar';
import { lessonsOf, listStudents, manage, passwordOf, type Student } from './coachApi';
import { drawingsOf, MAP_SHELF } from '../studio/drawings';

const when = (ms: number) =>
  new Date(ms).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

/** One child: every lesson with its exercises (✓ done), their password (hidden until asked), remove. */
export function CoachStudent() {
  const { userId = '' } = useParams();
  // A new key per child: nothing (a shown password, a message) carries over from the previous child.
  return <StudentPage key={userId} userId={userId} />;
}

function StudentPage({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student | null | undefined>(undefined);
  const [states, setStates] = useState<Map<string, { state: LessonState; at: number }>>(new Map());
  /** undefined: loading; null: never kept (account made before ADR 0018); false: could not load. */
  const [password, setPassword] = useState<string | null | undefined | false>(undefined);
  const [saving, setSaving] = useState(false);
  const [shown, setShown] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    // Apart from the rest: a missing student_passwords table must not hide the child's progress.
    passwordOf(userId)
      .then((kept) => {
        if (alive) setPassword(kept);
      })
      .catch(() => {
        if (alive) setPassword(false);
      });
    Promise.all([listStudents(), lessonsOf(userId)])
      .then(([list, rows]) => {
        if (!alive) return;
        setStudent(list.find((s) => s.id === userId) ?? null);
        setStates(new Map(rows.map((r) => [r.lessonId, { state: r.state, at: r.at }])));
      })
      .catch(() => {
        if (alive) setMsg('Chưa tải được. Kiểm tra mạng.');
      });
    return () => {
      alive = false;
    };
  }, [userId]);

  if (student === undefined) return <TopBar title="Đang tải…" back="/coach" />;
  if (student === null) return <TopBar title="Không tìm thấy bé này" back="/coach" />;

  const rowStates = new Map([...states].map(([id, r]) => [id, r.state]));
  const drawings = drawingsOf(rowStates);
  const maps = drawingsOf(rowStates, MAP_SHELF);

  const saveNewPassword = async () => {
    setSaving(true);
    const err = await manage({ action: 'setPassword', userId, password: newPassword });
    setSaving(false);
    if (err !== null) {
      setMsg(err);
      return;
    }
    setMsg(`Đã lưu mật khẩu mới của ${student.nickname}.`);
    setPassword(newPassword);
    setShown(true);
    setNewPassword('');
  };

  const remove = async () => {
    if (
      !window.confirm(
        `Xóa tài khoản ${student.nickname}? Mọi bài của bé sẽ mất, không lấy lại được.`,
      )
    )
      return;
    const err = await manage({ action: 'remove', userId });
    if (err === null) void navigate('/coach');
    else setMsg(err);
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar title={`${student.avatar} ${student.nickname} (${student.login})`} back="/coach" />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4">
        {msg !== null && (
          <p className="rounded-[8px] bg-sun/40 px-3 py-2" role="status" data-testid="student-msg">
            {msg}
          </p>
        )}
        <Panel className="flex flex-wrap items-center gap-3 p-4">
          <span className="font-display text-lg" data-testid="student-password">
            🔑 Mật khẩu:{' '}
            {password === undefined ? (
              '…'
            ) : password === false ? (
              <span className="text-ink-soft">Chưa tải được.</span>
            ) : password === null ? (
              <span className="text-ink-soft">Chưa lưu. Đặt mật khẩu mới để xem lại được.</span>
            ) : (
              <span className="font-code">{shown ? password : '••••••'}</span>
            )}
          </span>
          {typeof password === 'string' && (
            <Button
              title={shown ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              onClick={() => {
                setShown(!shown);
              }}
              data-testid="show-password"
            >
              {shown ? '🙈' : '👁'}
            </Button>
          )}
          <span className="flex-1" />
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void saveNewPassword();
            }}
          >
            <input
              value={newPassword}
              onChange={(e) => {
                setNewPassword(cleanPassword(e.target.value));
              }}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              placeholder="Mật khẩu mới"
              aria-label="Mật khẩu mới (6–20 chữ, số)"
              className="min-h-11 w-40 rounded-[10px] border-2 border-ink bg-white px-3 font-code"
              data-testid="new-password"
            />
            <Button
              tone="brand"
              type="submit"
              disabled={saving || !isPassword(newPassword)}
              data-testid="set-password"
            >
              Lưu
            </Button>
          </form>
          <Button tone="oops" onClick={() => void remove()} data-testid="remove-student">
            Xóa tài khoản
          </Button>
        </Panel>
        {catalog.courses().map((course) => (
          <Panel key={course.id} className="p-4">
            <h2 className="mb-2 flex items-center gap-2 text-2xl">
              {course.title}
              {course.draft === true && <DraftTag />}
            </h2>
            <ul className="flex flex-col divide-y divide-ink/10">
              {course.lessons.map((l) => {
                const row = states.get(l.id);
                const done = row?.state.exercisesDone ?? [];
                return (
                  <li key={l.id} className="flex flex-wrap items-center gap-2 py-2">
                    <span className="w-64 shrink-0">
                      <b>Bài {l.order}</b> · {l.title} {row?.state.done === true && '✅'}
                    </span>
                    {l.exercises.map((e, i) => (
                      <Link
                        key={e.id}
                        to={`/coach/s/${userId}/l/${l.id}?ex=${e.id}`}
                        className={`rounded-full border-2 px-3 py-1 text-sm ${done.includes(e.id) ? 'border-go bg-go/15' : row?.state.exercises?.[e.id] !== undefined ? 'border-sun-deep bg-sun/30' : 'border-ink/20 bg-white text-ink-soft'}`}
                        title={e.title}
                        data-testid={`see-${e.id}`}
                      >
                        {done.includes(e.id) ? '✓' : '○'} {i + 1}
                      </Link>
                    ))}
                    {row !== undefined && (
                      <span className="ml-auto text-sm text-ink-soft">{when(row.at)}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </Panel>
        ))}
        <Panel className="p-4" data-testid="student-drawings">
          <h2 className="mb-2 text-2xl">🎨 Xưởng vẽ · {drawings.length} tranh</h2>
          {drawings.length === 0 ? (
            <p className="text-ink-soft">Bé chưa vẽ tranh nào.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {drawings.map((d) => (
                <li key={d.id}>
                  <Link
                    to={`/coach/s/${userId}/studio/${d.id}`}
                    className="flex min-h-11 items-center gap-2 rounded-full border-2 border-ink/30 bg-white px-3 hover:bg-brand-soft"
                    data-testid={`see-drawing-${d.id}`}
                  >
                    🖼️ {d.title}
                    <span className="text-sm text-ink-soft">{when(d.changedAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        {catalog.maps() !== undefined && (
          <Panel className="p-4" data-testid="student-maps">
            <h2 className="mb-2 text-2xl">🗺️ Bản đồ phiêu lưu · {maps.length} bản đồ</h2>
            {maps.length === 0 ? (
              <p className="text-ink-soft">Bé chưa làm bản đồ nào.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {maps.map((d) => (
                  <li key={d.id}>
                    <Link
                      to={`/coach/s/${userId}/maps/${d.id}`}
                      className="flex min-h-11 items-center gap-2 rounded-full border-2 border-ink/30 bg-white px-3 hover:bg-brand-soft"
                      data-testid={`see-map-${d.id}`}
                    >
                      🗺️ {d.title}
                      <span className="text-sm text-ink-soft">{when(d.changedAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
      </main>
    </div>
  );
}
