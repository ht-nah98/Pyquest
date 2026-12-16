-- Passwords the coach sets for students, kept readable so the coach can tell a child who forgot
-- (spec 2026-12-16-coach-set-passwords-design.md, ADR 0018). Supabase Auth still holds the login password.
-- Written only by the students Edge Function (service role); read only by the coach.

create table public.student_passwords (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  password text not null check (password ~ '^[a-z0-9]{6,20}$'),
  updated_at timestamptz not null default now()
);

alter table public.student_passwords enable row level security;
-- RLS does not govern TRUNCATE, so take every default grant away and give back only select.
revoke all on public.student_passwords from anon, authenticated;
grant select on public.student_passwords to authenticated;

create policy "coach reads student passwords" on public.student_passwords
  for select to authenticated
  using ((select private.is_coach()));
