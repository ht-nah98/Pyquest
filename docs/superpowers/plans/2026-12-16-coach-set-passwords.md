# Coach-set student passwords Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (native; HLV has not allowed subagents). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace random 6-digit PINs with passwords the coach types, and let the coach read them back.

**Architecture:** Supabase Auth keeps the login password; the `students` Edge Function also upserts a readable copy into a
coach-only table `public.student_passwords`. The web reads it on the student page.

**Tech Stack:** React + TS (apps/web), Supabase (SQL migration, Deno Edge Function), Playwright with `e2e/fakeSupabase.ts`.

**Spec:** `docs/superpowers/specs/2026-12-16-coach-set-passwords-design.md`

## Global Constraints
- Password rule: `^[a-z0-9]{6,20}$` (web, Edge Function, SQL check).
- No random password anywhere; no new dependency.
- UI copy Vietnamese with diacritics; code/commits English.
- Never touch the real Supabase project.

## Review Focus
- Upper-case / spaces typed on iPad at login → lowercased and stripped, still signs in (unit test on `cleanPassword`).
- Old student with 6-digit PIN → still signs in; student page shows "Chưa lưu mật khẩu" (e2e).
- Student (not coach) reading `student_passwords` → gets nothing (fake mirrors RLS; SQL policy coach-only).
- Coach opens student page in front of the class → password hidden until 👁 (e2e checks hidden first).
- Save with invalid password (5 chars, accents) → button disabled; function also rejects with Vietnamese message.

---

### Task 1: Password rule module
**Files:** Create `apps/web/src/cloud/password.ts`, `apps/web/src/cloud/password.test.ts`
**Produces:** `PASSWORD: RegExp`, `isPassword(s: string): boolean`, `cleanPassword(s: string): string` (lowercase, drop
everything outside `[a-z0-9]`, cut to 20).
- [ ] Test: `isPassword('minh2015')` true; `'12345'`, `'a'.repeat(21)`, `'mình20'` false; `'123456'` true;
  `cleanPassword(' Minh 2015!')` → `'minh2015'`.
- [ ] Implement, run `npx vitest run src/cloud/password.test.ts` in apps/web → PASS. Commit.

### Task 2: Storage + Edge Function
**Files:** Create `supabase/migrations/20261216000000_student_passwords.sql`; modify `supabase/functions/students/index.ts`.
- [ ] Table `student_passwords(user_id uuid pk references profiles on delete cascade, password text not null check
  (password ~ '^[a-z0-9]{6,20}$'), updated_at timestamptz default now())`, RLS on, one `select` policy for
  `private.is_coach()`, revoke all from anon.
- [ ] Function: `create { login, nickname, avatar, password }`, `setPassword { userId, password }`; both validate, set Auth
  password, then upsert the row. Message: `Mật khẩu: 6–20 chữ thường không dấu hoặc số`.
- [ ] Commit.

### Task 3: Web + fake + e2e
**Files:** modify `apps/web/src/features/coach/{coachApi.ts,CoachHome.tsx,CoachStudent.tsx}`,
`apps/web/src/features/profile/LoginScreen.tsx`, `apps/web/e2e/{fakeSupabase.ts,cloud.spec.ts,studio-cloud.spec.ts}`.
- **Produces:** `passwordOf(userId: string): Promise<string | null>` in coachApi; `Action` union with `password`.
- [ ] e2e first (cloud.spec): create `an` with `an2015` → result says `mật khẩu an2015`; login `AN2015` works;
  student page: `student-password` hides it, `show-password` reveals `an2015`; `new-password` + `set-password` to
  `an2016` → status says saved, old fails, new works. A student seeded without a row shows `Chưa lưu`.
- [ ] Fake: `student_passwords` GET (coach only), create/setPassword store it.
- [ ] UI: remove `randomPin` and 🎲; empty password inputs using `cleanPassword`; login label "Mật khẩu".
- [ ] Run `npx playwright test e2e/cloud.spec.ts e2e/studio-cloud.spec.ts` → PASS; screenshots at 1280×720 and iPad. Commit.

### Task 4: Docs + full check
- [ ] New ADR 0018 (readable student passwords); note in ADR 0006; `deployment-ops.md` (forgotten password, deploy order).
- [ ] `npm run lint && npm run typecheck && npm run test && npm run content:check`, then full `npm run e2e` (sequential).
- [ ] Antigravity (Gemini) review of the branch diff via `omc ask`; fix what holds up. Commit.
