import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { streamResponse } from 'npm:@lovable.dev/ai-gateway@0.2.1';
import type {} from '../_shared/ai-gateway/models.d.ts';
import { allowedCompanionPaths, companionProposalSchema, validateProfileProposal } from '../_shared/companionActions.ts';
const bodySchema = z.object({ messages: z.array(z.object({ role: z.enum(['user','assistant']), content: z.string().max(8000) })).min(1).max(30), language: z.enum(['en','fr','ru','es','ar','pt']), page: z.string().max(200) });
const headers = { ...corsHeaders, 'Content-Type': 'application/json' };
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const auth = req.headers.get('Authorization');
    if (!auth) return Response.json({ error: 'Sign in required' }, { status: 401, headers });
    const url = Deno.env.get('SUPABASE_URL'); const key = Deno.env.get('SUPABASE_ANON_KEY');
    if (!url || !key) return Response.json({ error: 'Service unavailable' }, { status: 503, headers });
    const client = createClient(url, key, { global: { headers: { Authorization: auth } } });
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user) return Response.json({ error: 'Sign in required' }, { status: 401, headers });
    const parsed = bodySchema.safeParse(await req.json());
    if (!parsed.success) return Response.json({ error: 'Invalid request' }, { status: 400, headers });
    const { messages, language, page } = parsed.data;
    const [profile, events, jobs, communities] = await Promise.all([
      client.from('profiles').select('id,name,bio,about_me,city,country,professional_title,website').eq('id', user.id).maybeSingle(),
      client.from('events').select('id,title,start_date,location').gte('start_date', new Date().toISOString()).order('start_date').limit(12),
      client.from('job_postings').select('id,title,location').limit(12),
      client.from('communities').select('id,name,description').limit(12),
    ]);
    const format = { type: 'json_schema' as const, name: 'yat_companion', strict: true,
      schema: { type: 'object', additionalProperties: false, required: ['reply','action','path','query','draft','patch'], properties: {
        reply: { type: 'string' }, action: { type: 'string', enum: ['none','navigate','update_profile','search','compose_post','compose_product','compose_event'] },
        path: { type: 'string' }, query: { type: 'string' }, draft: { type: 'string' }, patch: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['field','value'], properties: { field: { type: 'string' }, value: { type: 'string' } } } },
      } },
    };
    const stream = await streamResponse({ model: 'openai/gpt-6.1-sol',
      instructions: `You are YAT's helpful companion. Respond in ${language}. Current page: ${page}. You may propose ONE action, never claim it was executed. The UI requires explicit confirmation for profile updates. Publication is always a draft requiring a separate publish confirmation. No messages or purchases can be executed. Never invent records, affiliations or achievements. For update_profile only the user's explicitly requested changes to name,bio,about_me,city,country,professional_title,website. No other fields. Navigation paths: ${allowedCompanionPaths.join(',')}. For search return the concise search query. For compositions return draft text. Use empty strings and [] for unused fields. Real accessible data: ${JSON.stringify({ profile: profile.data, events: events.data, jobs: jobs.data, communities: communities.data })}`,
      input: messages, text: { format },
    });
    let text = '';
    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') text += event.delta;
      if (event.type === 'error' || event.type === 'response.failed' || event.type === 'response.incomplete') throw new Error('Incomplete response');
    }
    const proposal = companionProposalSchema.parse(JSON.parse(text));
    if (proposal.action === 'update_profile') validateProfileProposal(proposal.patch);
    if (proposal.action === 'navigate' && !allowedCompanionPaths.includes(proposal.path)) throw new Error('Invalid destination');
    return Response.json(proposal, { headers });
  } catch (error) {
    console.error('companion request failed', error instanceof Error ? error.name : 'Unknown');
    return Response.json({ error: 'The assistant could not complete this request. Please try again.' }, { status: 500, headers });
  }
});
