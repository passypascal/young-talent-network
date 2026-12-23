// Account operations reserved to the super administrator: read account status, create an account (by invitation or with a
// temporary password), send a reset link to the holder, set a temporary password on an existing account.
// An existing password is never read. A temporary password is generated here, returned once to the acting super
// administrator, and never stored in readable form or written to a log. The holder must replace it at the next sign-in.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { canReceiveTemporaryPassword, generateTemporaryPassword, mustChangePassword } from '../_shared/tempPassword.ts';

const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('info'), user_id: z.string().uuid() }),
  z.object({ action: z.literal('reset_password'), user_id: z.string().uuid() }),
  z.object({ action: z.literal('set_temporary_password'), user_id: z.string().uuid() }),
  z.object({
    action: z.literal('create'),
    email: z.string().trim().toLowerCase().email().max(255),
    name: z.string().trim().min(2).max(100),
    user_type: z.enum(['talent', 'organization', 'agent']),
    delivery: z.enum(['invite', 'temporary_password']).default('invite'),
  }),
]);

const PUBLISHED = 'https://young-talent-network.lovable.app';
const ALLOWED_ORIGIN = /^(https:\/\/[a-z0-9-]+\.(lovable\.app|lovableproject\.com)|http:\/\/localhost:\d+)$/;
// Accounts created through Telegram or VK carry a technical address that cannot receive mail.
const UNDELIVERABLE = /@(telegram\.yat\.local|vk\.lovable\.local)$|\.local$/;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

  // 1. Who is calling
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'unauthorized' }, 401);
  const { data: caller, error: callerError } = await admin.auth.getUser(token);
  if (callerError || !caller?.user) return json({ error: 'unauthorized' }, 401);
  const actorId = caller.user.id;

  // 2. Only the super administrator role, read from the roles table on every call
  const { data: role, error: roleError } = await admin.from('user_roles').select('role').eq('user_id', actorId).eq('role', 'super_admin').maybeSingle();
  if (roleError) return json({ error: 'server_error' }, 500);
  if (!role) return json({ error: 'forbidden' }, 403);

  // 3. Input
  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ error: 'invalid_body' }, 400); }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return json({ error: 'invalid_input', fields: parsed.error.flatten().fieldErrors }, 400);
  const input = parsed.data;

  const origin = req.headers.get('origin') ?? '';
  const redirectTo = `${ALLOWED_ORIGIN.test(origin) ? origin : PUBLISHED}/reset-password`;
  const audit = (action: string, targetId: string, details: Record<string, unknown>) =>
    admin.from('admin_audit_log').insert({ actor_id: actorId, actor_role: 'super_admin', action, target_table: 'accounts', target_id: targetId, details });

  try {
    if (input.action === 'info') {
      const { data, error } = await admin.auth.admin.getUserById(input.user_id);
      if (error || !data?.user) return json({ error: 'not_found' }, 404);
      const u = data.user;
      const { data: roles } = await admin.from('user_roles').select('role').eq('user_id', u.id);
      return json({
        email: u.email ?? null,
        can_receive_email: !!u.email && !UNDELIVERABLE.test(u.email),
        providers: (u.identities ?? []).map((i) => i.provider),
        email_confirmed: !!u.email_confirmed_at,
        invited_at: u.invited_at ?? null,
        created_at: u.created_at,
        last_sign_in_at: u.last_sign_in_at ?? null,
        roles: (roles ?? []).map((r) => r.role),
        must_change_password: mustChangePassword(u),
        can_set_temporary_password: !!u.email && canReceiveTemporaryPassword({ roles: (roles ?? []).map((r) => r.role), isSelf: u.id === actorId }),
      });
    }

    if (input.action === 'reset_password') {
      const { data, error } = await admin.auth.admin.getUserById(input.user_id);
      if (error || !data?.user) return json({ error: 'not_found' }, 404);
      const email = data.user.email;
      if (!email || UNDELIVERABLE.test(email)) return json({ error: 'no_deliverable_email' }, 422);
      const anon = createClient(url, anonKey, { auth: { persistSession: false } });
      const { error: sendError } = await anon.auth.resetPasswordForEmail(email, { redirectTo });
      if (sendError) {
        await audit('password_reset_failed', input.user_id, { reason: sendError.status === 429 ? 'rate_limited' : 'send_failed' });
        return json({ error: sendError.status === 429 ? 'rate_limited' : 'send_failed' }, sendError.status === 429 ? 429 : 502);
      }
      await audit('password_reset_link_sent', input.user_id, { delivery: 'email_to_holder' });
      await admin.rpc('push_notification', {
        _user: input.user_id, _actor: actorId, _type: 'account_security',
        _title: 'Réinitialisation du mot de passe demandée',
        _message: 'L’administration vous a envoyé par e-mail un lien temporaire. Si vous ne souhaitez pas changer de mot de passe, ignorez-le : votre mot de passe actuel reste valable.',
        _link: '/talent-dashboard',
      });
      return json({ ok: true });
    }

    if (input.action === 'set_temporary_password') {
      const { data, error } = await admin.auth.admin.getUserById(input.user_id);
      if (error || !data?.user) return json({ error: 'not_found' }, 404);
      const target = data.user;
      const { data: roles, error: rolesError } = await admin.from('user_roles').select('role').eq('user_id', target.id);
      if (rolesError) return json({ error: 'server_error' }, 500);
      if (!target.email) return json({ error: 'no_email' }, 422);
      if (!canReceiveTemporaryPassword({ roles: (roles ?? []).map((r) => r.role), isSelf: target.id === actorId })) {
        await audit('temporary_password_refused', target.id, { reason: 'protected_account' });
        return json({ error: 'protected_account' }, 403);
      }
      const temporary = generateTemporaryPassword();
      const confirmEmail = !target.email_confirmed_at;
      const { error: updateError } = await admin.auth.admin.updateUserById(target.id, {
        password: temporary, app_metadata: { must_change_password: true }, ...(confirmEmail ? { email_confirm: true } : {}),
      });
      if (updateError) {
        await audit('temporary_password_failed', target.id, { reason: 'update_failed' });
        return json({ error: 'update_failed' }, 502);
      }
      await audit('temporary_password_set', target.id, { must_change_at_next_sign_in: true, email_confirmed_by_administration: confirmEmail });
      await admin.rpc('push_notification', {
        _user: target.id, _actor: actorId, _type: 'account_security',
        _title: 'Mot de passe temporaire défini par l’administration',
        _message: 'Votre ancien mot de passe ne fonctionne plus. L’administration vous transmet un mot de passe temporaire, que vous devrez remplacer à votre prochaine connexion.',
        _link: '/talent-dashboard',
      });
      return json({ ok: true, temporary_password: temporary });
    }

    if (input.delivery === 'temporary_password') {
      // The account is created at once, without any e-mail. No role is granted.
      const temporary = generateTemporaryPassword();
      const { data, error } = await admin.auth.admin.createUser({
        email: input.email, password: temporary, email_confirm: true,
        user_metadata: { name: input.name, user_type: input.user_type }, app_metadata: { must_change_password: true },
      });
      if (error || !data?.user) {
        const exists = /already|registered|exists/i.test(error?.message ?? '');
        return json({ error: exists ? 'already_exists' : 'create_failed' }, exists ? 409 : 502);
      }
      await audit('account_created_with_temporary_password', data.user.id, { name: input.name, user_type: input.user_type, must_change_at_next_sign_in: true });
      return json({ ok: true, user_id: data.user.id, temporary_password: temporary });
    }

    // create: the holder receives an invitation and chooses their own password. No role is granted.
    const { data, error } = await admin.auth.admin.inviteUserByEmail(input.email, { data: { name: input.name, user_type: input.user_type }, redirectTo });
    if (error || !data?.user) {
      const exists = /already|registered|exists/i.test(error?.message ?? '');
      const code = exists ? 'already_exists' : error?.status === 429 ? 'rate_limited' : 'invite_failed';
      return json({ error: code }, exists ? 409 : error?.status === 429 ? 429 : 502);
    }
    await audit('account_invited', data.user.id, { name: input.name, user_type: input.user_type });
    return json({ ok: true, user_id: data.user.id });
  } catch (_e) {
    console.error('admin-accounts failed', input.action);
    return json({ error: 'server_error' }, 500);
  }
});
