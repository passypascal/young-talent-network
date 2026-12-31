import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { transcribeAudio } from 'npm:@lovable.dev/ai-gateway@0.3.4';
import type {} from '../_shared/ai-gateway/models.d.ts';

const headers = { ...corsHeaders, 'Content-Type': 'application/json' };
const languageSchema = z.enum(['en','fr','ru','es','ar','pt']);
const MAX_BYTES = 10 * 1024 * 1024;

// Turns one short voice request from a signed-in member into text. The audio is not stored.
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const auth = req.headers.get('Authorization');
    const url = Deno.env.get('SUPABASE_URL'); const key = Deno.env.get('SUPABASE_ANON_KEY');
    if (!auth?.startsWith('Bearer ')) return Response.json({ error: 'Sign in required' }, { status: 401, headers });
    if (!url || !key) return Response.json({ error: 'Service unavailable' }, { status: 503, headers });
    const client = createClient(url, key, { global: { headers: { Authorization: auth } } });
    const { data, error } = await client.auth.getClaims(auth.slice(7));
    if (error || !data?.claims?.sub || data.claims.role !== 'authenticated') return Response.json({ error: 'Sign in required' }, { status: 401, headers });

    const form = await req.formData().catch(() => null);
    const file = form?.get('audio');
    const language = languageSchema.safeParse(form?.get('language'));
    if (!(file instanceof File) || !language.success) return Response.json({ error: 'Invalid request' }, { status: 400, headers });
    if (file.size > MAX_BYTES || !/^(audio|video)\//.test(file.type)) return Response.json({ error: 'Invalid audio' }, { status: 400, headers });
    // No recognizable speech is an expected outcome, not a failed request.
    if (file.size < 1024) return Response.json({ text: '', reason: 'empty' }, { headers });

    const result = await transcribeAudio({ model: 'openai/gpt-transcribe', file }) // no language hint: the spoken language is detected;
    const text = (typeof result === 'string' ? result : result.text ?? '').trim().slice(0, 4000);
    if (!text) return Response.json({ text: '', reason: 'empty' }, { headers });
    return Response.json({ text }, { headers });
  } catch (error) {
    console.error('transcription failed', error instanceof Error ? error.message.slice(0, 200) : 'Unknown');
    return Response.json({ error: 'Transcription failed' }, { status: 502, headers });
  }
});
