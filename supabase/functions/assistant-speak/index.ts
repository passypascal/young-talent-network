import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { generateSpeech } from 'npm:@lovable.dev/ai-gateway@0.3.4';
import type {} from '../_shared/ai-gateway/models.d.ts';

const headers = { ...corsHeaders, 'Content-Type': 'application/json' };
const bodySchema = z.object({ text: z.string().trim().min(1).max(1500) });

// Reads one assistant reply aloud for a signed-in member. Nothing is stored.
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
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: 'Invalid request' }, { status: 400, headers });

    const audio = await generateSpeech({
      model: 'google/gemini-3.8-flash-tts',
      contents: [{ role: 'user', parts: [{ text: parsed.data.text }] }],
      generationConfig: { speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } } },
    });
    return new Response(audio.body, { headers: { ...corsHeaders, 'Content-Type': audio.contentType || 'audio/wav', 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('speech failed', error instanceof Error ? error.message.slice(0, 200) : 'Unknown');
    return Response.json({ error: 'Speech failed' }, { status: 502, headers });
  }
});
