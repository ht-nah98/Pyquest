// The coach's account tools: add a student, set a new password, remove a student.
// Runs inside Supabase with the service role key, which never leaves Supabase (spec §2).
import { createClient } from 'npm:@supabase/supabase-js@2.58.0';

const DOMAIN = 'hs.pyquest.invalid';
const LOGIN = /^[a-z0-9_]{2,20}$/;
// Same rule as apps/web/src/cloud/password.ts and the student_passwords SQL check.
const PASSWORD = /^[a-z0-9]{6,20}$/;
const PASSWORD_MSG = 'Mật khẩu: 6–20 chữ thường không dấu hoặc số';
// typeof first: String(undefined) is 'undefined', which the rule would accept.
const isPassword = (p: unknown): p is string => typeof p === 'string' && PASSWORD.test(p);

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}

type Body =
  | { action: 'create'; login: string; nickname: string; avatar: string; password: string }
  | { action: 'setPassword'; userId: string; password: string }
  | { action: 'remove'; userId: string };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'method' });

  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    { auth: { persistSession: false } },
  );

  // Only the coach may call this.
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
  const { data: who } = await admin.auth.getUser(token);
  if (who.user === null) return reply(401, { error: 'login' });
  const { data: me } = await admin.from('profiles').select('role').eq('id', who.user.id).single();
  if (me?.role !== 'coach') return reply(403, { error: 'coach only' });

  // The readable copy the coach sees on the student's page (coach-only table, ADR 0018).
  const keepPassword = async (userId: string, password: string): Promise<string | null> => {
    const { error } = await admin
      .from('student_passwords')
      .upsert({ user_id: userId, password, updated_at: new Date().toISOString() });
    return error === null ? null : error.message;
  };

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return reply(400, { error: 'json' });
  }

  if (body.action === 'create') {
    const login = String(body.login ?? '')
      .trim()
      .toLowerCase();
    const nickname = String(body.nickname ?? '').trim();
    const avatar = String(body.avatar ?? '🐣');
    if (!LOGIN.test(login))
      return reply(400, {
        error: 'login',
        message: 'Tên đăng nhập: 2–20 chữ thường không dấu, số hoặc _',
      });
    if (nickname.length < 1 || nickname.length > 24)
      return reply(400, { error: 'nickname', message: 'Biệt danh 1–24 ký tự' });
    if (!isPassword(body.password)) return reply(400, { error: 'password', message: PASSWORD_MSG });
    const { data: taken } = await admin
      .from('profiles')
      .select('id')
      .eq('login', login)
      .maybeSingle();
    if (taken !== null) return reply(409, { error: 'taken', message: 'Tên đăng nhập này đã có' });
    const { data, error } = await admin.auth.admin.createUser({
      email: `${login}@${DOMAIN}`,
      password: body.password,
      email_confirm: true,
    });
    if (error !== null || data.user === null)
      return reply(400, { error: 'auth', message: error?.message });
    const { error: e2 } = await admin
      .from('profiles')
      .insert({ id: data.user.id, login, nickname, avatar, role: 'student' });
    if (e2 !== null) {
      await admin.auth.admin.deleteUser(data.user.id);
      return reply(400, { error: 'profile', message: e2.message });
    }
    const e3 = await keepPassword(data.user.id, body.password);
    if (e3 !== null) {
      // Undo the whole account (profiles cascade), so the coach can simply try again.
      await admin.auth.admin.deleteUser(data.user.id);
      return reply(400, { error: 'password', message: e3 });
    }
    return reply(200, { id: data.user.id });
  }

  // setPassword and remove only touch student accounts, never the coach.
  const { data: target } = await admin
    .from('profiles')
    .select('role')
    .eq('id', body.userId)
    .maybeSingle();
  if (target?.role !== 'student') return reply(404, { error: 'student' });

  if (body.action === 'setPassword') {
    if (!isPassword(body.password)) return reply(400, { error: 'password', message: PASSWORD_MSG });
    const { error } = await admin.auth.admin.updateUserById(body.userId, {
      password: body.password,
    });
    if (error !== null) return reply(400, { error: 'auth', message: error.message });
    const e3 = await keepPassword(body.userId, body.password);
    // Auth already has the new password: say so, the coach must not believe the old one still works.
    return e3 === null
      ? reply(200, { ok: true })
      : reply(500, {
          error: 'kept',
          message: `Đã đổi mật khẩu đăng nhập thành ${body.password}, nhưng chưa lưu được để xem lại: ${e3}`,
        });
  }
  if (body.action === 'remove') {
    const { error } = await admin.auth.admin.deleteUser(body.userId);
    return error === null
      ? reply(200, { ok: true })
      : reply(400, { error: 'auth', message: error.message });
  }
  return reply(400, { error: 'action' });
});
