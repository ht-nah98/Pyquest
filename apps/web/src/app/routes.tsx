import type { ReactNode } from 'react';
import { createBrowserRouter, Navigate, useParams, type RouteObject } from 'react-router';
import { CourseList } from '../features/course/CourseList';
import { CourseMap } from '../features/course/CourseMap';
import { LoginScreen } from '../features/profile/LoginScreen';
import { ProfilePicker } from '../features/profile/ProfilePicker';
import { CoachHome } from '../features/coach/CoachHome';
import { CoachStudent } from '../features/coach/CoachStudent';
import { CoachCode } from '../features/coach/CoachCode';
import { cloud } from '../cloud/client';
import { opensLesson, seesCourse } from '../content/access';
import { catalog } from '../content/catalog';
import { CodeScreen } from '../features/code/CodeScreen';
import { PlayScreen } from '../features/code/PlayScreen';
import { CoachNotesWindow } from '../features/slides/CoachNotesWindow';
import { LessonSlides } from '../features/slides/LessonSlides';
import { CoachReview } from '../features/coach/CoachReview';
import { StudioEditor } from '../features/studio/StudioEditor';
import { StudioList } from '../features/studio/StudioList';
import { NeedCourse } from './NeedCourse';
import { useSession } from './session';

function NeedProfile({ children }: { children: ReactNode }) {
  const { profile, ready } = useSession();
  if (!ready) return null;
  return profile === null ? <Navigate to="/" replace /> : children;
}

const guard = (el: ReactNode) => <NeedProfile>{el}</NeedProfile>;

/**
 * Every page of a course or of one of its lessons goes through here: typing the address of something the
 * coach has not approved yet leads a child back to the course list (AGENTS.md §9.5, ADR 0011).
 */
function NeedApproved({ children }: { children: ReactNode }) {
  const { courseId, lessonId } = useParams();
  const role = useSession().profile?.role ?? 'student';
  const course =
    lessonId === undefined ? catalog.course(courseId ?? '') : catalog.courseOf(lessonId);
  // An unknown course or lesson: the page itself says so.
  if (course === undefined) return children;
  const ok =
    lessonId === undefined ? seesCourse(course, role) : opensLesson(course, lessonId, role);
  if (!ok) return <Navigate to="/courses" replace />;
  return (
    <NeedCourse key={course.id} courseId={course.id}>
      {children}
    </NeedCourse>
  );
}

const courseGuard = (el: ReactNode) => guard(<NeedApproved>{el}</NeedApproved>);

function NeedCoach({ children }: { children: ReactNode }) {
  const { profile, ready } = useSession();
  if (!ready) return null;
  return profile?.role === 'coach' ? children : <Navigate to="/" replace />;
}

const coachOnly = (el: ReactNode) => <NeedCoach>{el}</NeedCoach>;

/** A child's code in one lesson: the coach's page needs that lesson's course too. */
function NeedLessonCourse({ children }: { children: ReactNode }) {
  const course = catalog.courseOf(useParams()['lessonId'] ?? '');
  if (course === undefined) return children;
  return (
    <NeedCourse key={course.id} courseId={course.id}>
      {children}
    </NeedCourse>
  );
}

/** With Supabase, '/' is sign-in; without it, the on-device profile picker (spec 2026-11-05 §6). */
function Home() {
  const { profile, ready } = useSession();
  if (!ready) return null;
  if (cloud === null) return <ProfilePicker />;
  return profile === null ? <LoginScreen /> : <Navigate to="/courses" replace />;
}

/**
 * Dev server only (ADR 0010): `npm run build` drops this branch, so an unfinished game never reaches the
 * children's site (AGENTS.md §9.5).
 */
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/coach/prototype',
        hydrateFallbackElement: <></>,
        lazy: async () => {
          const { PrototypePlay } = await import('../features/coach/PrototypePlay');
          return { element: coachOnly(<PrototypePlay />) };
        },
      },
    ]
  : [];

export const router = createBrowserRouter(
  [
    { path: '/', element: <Home /> },
    { path: '/courses', element: guard(<CourseList />) },
    { path: '/c/:courseId', element: courseGuard(<CourseMap />) },
    { path: '/l/:lessonId', element: courseGuard(<LessonSlides />) },
    { path: '/l/:lessonId/notes', element: courseGuard(<CoachNotesWindow />) },
    { path: '/l/:lessonId/code', element: courseGuard(<CodeScreen />) },
    { path: '/l/:lessonId/play', element: courseGuard(<PlayScreen />) },
    { path: '/studio', element: guard(<StudioList />) },
    { path: '/studio/:drawingId', element: guard(<StudioEditor />) },
    { path: '/maps', element: guard(<StudioList kind="maps" />) },
    { path: '/maps/:drawingId', element: guard(<StudioEditor kind="maps" />) },
    { path: '/coach', element: coachOnly(<CoachHome />) },
    { path: '/coach/s/:userId', element: coachOnly(<CoachStudent />) },
    { path: '/coach/review', element: coachOnly(<CoachReview />) },
    {
      path: '/coach/s/:userId/l/:lessonId',
      element: coachOnly(
        <NeedLessonCourse>
          <CoachCode />
        </NeedLessonCourse>,
      ),
    },
    { path: '/coach/s/:userId/studio/:drawingId', element: coachOnly(<CoachCode />) },
    { path: '/coach/s/:userId/maps/:mapId', element: coachOnly(<CoachCode />) },
    ...devRoutes,
    // On GitHub Pages the app lives under /Pyquest/ (vite `base`); locally under /.
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
);
