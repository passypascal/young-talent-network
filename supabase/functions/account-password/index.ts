// Lets a signed-in holder replace the temporary password the administration set on their account.
// Only works while the protected "must change password" flag is on. No password is stored, returned or logged.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, mustChangePassword } from '../_shared/tempPassword.ts';

const Body = z.object({ password: z.string().min(MIN_PASSWORD_LENGTH).max(MAX_PASSWORD_LENGTH) });
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'unauthorized' }, 401);
  const { data: caller, error: callerError } = await admin.auth.getUser(token);
  if (callerError || !caller?.user) return json({ error: 'unauthorized' }, 401);
  const user = caller.user;

  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ error: 'invalid_body' }, 400); }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return json({ error: 'invalid_input', fields: parsed.error.flatten().fieldErrors }, 400);

  // The flag is read from the sign-in system, not from the caller's token, which may be out of date.
  if (!mustChangePassword(user)) return json({ error: 'not_required' }, 409);

  try {
    // The new password must differ from the temporary one: if it still signs in, it is the same.
    if (user.email) {
      const probe = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data: same } = await probe.auth.signInWithPassword({ email: user.email, password: parsed.data.password });
      if (same?.session) {
        await probe.auth.signOut({ scope: 'local' });
        return json({ error: 'same_as_temporary' }, 422);
      }
    }
    const { error } = await admin.auth.admin.updateUserById(user.id, { password: parsed.data.password, app_metadata: { must_change_password: false } });
    if (error) {
      const weak = /weak|pwned|leaked|characters|strength/i.test(error.message ?? '') || (error as { code?: string }).code === 'weak_password';
      return json({ error: weak ? 'weak_password' : 'update_failed' }, weak ? 422 : 502);
    }
    await admin.from('admin_audit_log').insert({ actor_id: user.id, actor_role: 'holder', action: 'temporary_password_replaced', target_table: 'accounts', target_id: user.id, details: {} });
    return json({ ok: true });
  } catch (_e) {
    console.error('account-password failed');
    return json({ error: 'server_error' }, 500);
  }
});
