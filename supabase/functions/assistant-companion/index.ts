import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { streamResponse } from 'npm:@lovable.dev/ai-gateway@0.3.4';
import type {} from '../_shared/ai-gateway/models.d.ts';
import { allStaffPaths, companionActionTypes, companionProposalSchema, isAdminRole, pathsForRoles, searchTargets, validateProfileProposal } from '../_shared/companionActions.ts';
import type { CompanionStat } from '../_shared/companionActions.ts';

const bodySchema = z.object({
  messages: z.array(z.object({ role: z.enum(['user','assistant']), content: z.string().max(8000) })).min(1).max(30),
  language: z.enum(['en','fr','ru','es','ar','pt']), page: z.string().max(200), voice: z.boolean().optional(),
});
const headers = { ...corsHeaders, 'Content-Type': 'application/json' };

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const auth = req.headers.get('Authorization');
    if (!auth?.startsWith('Bearer ')) return Response.json({ error: 'Sign in required' }, { status: 401, headers });
    const url = Deno.env.get('SUPABASE_URL'); const key = Deno.env.get('SUPABASE_ANON_KEY');
    if (!url || !key) return Response.json({ error: 'Service unavailable' }, { status: 503, headers });
    const client = createClient(url, key, { global: { headers: { Authorization: auth } } });
    const { data, error } = await client.auth.getClaims(auth.slice(7));
    if (error || !data?.claims?.sub || data.claims.role !== 'authenticated') return Response.json({ error: 'Sign in required' }, { status: 401, headers });
    const user = { id: data.claims.sub };
    const parsed = bodySchema.safeParse(await req.json());
    if (!parsed.success) return Response.json({ error: 'Invalid request' }, { status: 400, headers });
    const { messages, language, page, voice } = parsed.data;

    // Roles are read on the server for every request; the browser's claim is never trusted.
    const [roleRows, profile, events, jobs, communities] = await Promise.all([
      client.from('user_roles').select('role').eq('user_id', user.id),
      client.from('profiles').select('id,name,bio,about_me,city,country,professional_title,website').eq('id', user.id).maybeSingle(),
      client.from('events').select('id,title,start_date,location').gte('start_date', new Date().toISOString()).order('start_date').limit(12),
      client.from('job_postings').select('id,title,location').limit(12),
      client.from('communities').select('id,name,description').limit(12),
    ]);
    if (roleRows.error) throw new Error('Roles unavailable');
    const roles = (roleRows.data ?? []).map(r => String(r.role));
    const allowedPaths = pathsForRoles(roles);
    const isAdmin = isAdminRole(roles);

    const format = { type: 'json_schema' as const, name: 'yat_companion', strict: true,
      schema: { type: 'object', additionalProperties: false, required: ['reply','action','path','query','target','draft','patch'], properties: {
        reply: { type: 'string' }, action: { type: 'string', enum: [...companionActionTypes] },
        path: { type: 'string' }, query: { type: 'string' }, target: { type: 'string', enum: [...searchTargets] }, draft: { type: 'string' },
        patch: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['field','value'], properties: { field: { type: 'string' }, value: { type: 'string' } } } },
      } },
    };
    const stream = await streamResponse({ model: 'openai/gpt-6.1-sol',
      instructions: `You are YAT's helpful companion. Reply in the language of the member's latest message; when it is unclear, reply in ${language}. Current page: ${page}.
${voice ? 'The member is speaking to you and your reply is read aloud: answer in one or two short spoken sentences, no markdown, no lists, no links.' : ''}
Choose exactly ONE action and never claim something was published, sent, bought or saved.
- navigate: open a page. Allowed paths for this account: ${allowedPaths.join(', ')}. Wallet = /yat-coin?tab=wallet, talent coins market = /yat-coin, own profile = /profile, the member's own statistics and activity = /talent-dashboard, private settings = /talent-dashboard?tab=settings.
- search: find talents, news, events, courses, opportunities or media. Set target and a short query of one to three keywords in the language of the content.
- update_profile: only changes the member explicitly asked for, to name, bio, about_me, city, country, professional_title, website. The app asks for confirmation.
- compose_post, compose_product, compose_event: write the draft text in draft. The app opens the form; the member publishes it themselves.
- admin_stats: platform statistics. ${isAdmin ? 'This account is an administrator: use it when asked for statistics, and do not state any number yourself, the app shows the real figures.' : 'This account is NOT an administrator: never use it.'}
- unavailable: the request needs something YAT cannot do through the assistant. This includes sending messages, paying, buying or selling coins (YAT Coin is a demonstration with transactions disabled), deleting accounts${roles.includes('super_admin') ? '' : ', creating advertisements (reserved to the super administrator)'}${isAdmin ? '' : ', and every administration task'}. Say plainly what is not possible and, when useful, which page comes closest.
- none: a plain answer.
${roles.includes('super_admin') ? 'To prepare an advertisement, navigate to /admin?tab=superadmin&section=advertisements. ' : ''}${isAdmin ? 'Drafts and content are managed at /admin?tab=content. ' : ''}
Never invent records, people, figures, affiliations or achievements. Use empty strings and [] for unused fields. Real data this member can see: ${JSON.stringify({ profile: profile.data, events: events.data, jobs: jobs.data, communities: communities.data })}`,
      input: messages, text: { format },
    });
    let text = '';
    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') text += event.delta;
      if (event.type === 'error' || event.type === 'response.failed' || event.type === 'response.incomplete') throw new Error('Incomplete response');
    }
    const proposal = companionProposalSchema.parse(JSON.parse(text));
    proposal.denied = false; proposal.stats = undefined;
    if (proposal.action === 'update_profile') validateProfileProposal(proposal.patch);
    if (proposal.action === 'navigate' && !allowedPaths.includes(proposal.path)) {
      if (!allStaffPaths.includes(proposal.path)) throw new Error('Invalid destination');
      proposal.action = 'none'; proposal.denied = true; proposal.path = '';
    }
    if (proposal.action === 'admin_stats') {
      if (!isAdmin) { proposal.action = 'none'; proposal.denied = true; }
      else {
        const count = async (table: 'profiles' | 'posts' | 'events' | 'marketplace_listings', column = 'id') => {
          const r = await client.from(table).select(column, { count: 'exact', head: true });
          return r.error ? null : r.count;
        };
        const [members, posts, eventCount, products, verifications, ads] = await Promise.all([
          count('profiles'), count('posts'), count('events'), count('marketplace_listings'),
          client.from('verification_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending').then(r => r.error ? null : r.count),
          client.from('advertisements').select('id', { count: 'exact', head: true }).eq('is_active', true).then(r => r.error ? null : r.count),
        ]);
        const stats: CompanionStat[] = [
          { key: 'statMembers', value: members }, { key: 'statPosts', value: posts }, { key: 'statEvents', value: eventCount },
          { key: 'statProducts', value: products }, { key: 'statVerifications', value: verifications }, { key: 'statAds', value: ads },
        ];
        proposal.stats = stats; proposal.path = '/admin';
      }
    }
    return Response.json(proposal, { headers });
  } catch (error) {
    console.error('companion request failed', error instanceof Error ? error.message.slice(0, 200) : 'Unknown');
    return Response.json({ error: 'The assistant could not complete this request. Please try again.' }, { status: 500, headers });
  }
});
