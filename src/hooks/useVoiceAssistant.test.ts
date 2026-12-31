import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FunctionsHttpError } from '@supabase/supabase-js';
const mocks = vi.hoisted(() => ({ getSession: vi.fn(), refreshSession: vi.fn(), invoke: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: mocks, functions: { invoke: mocks.invoke } } }));
import { transcribeVoice } from './useVoiceAssistant';
const audio = new Blob(['recording'], { type: 'audio/webm' });
describe('voice authentication', () => {
  beforeEach(() => { vi.resetAllMocks(); });
  it('treats a successful empty transcription as no speech, not a service failure', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'member-token' } } });
    mocks.invoke.mockResolvedValue({ data: { text: '', reason: 'empty' }, error: null });
    expect(await transcribeVoice(audio, 'fr')).toEqual({ problem: 'voiceEmpty' });
    expect(mocks.refreshSession).not.toHaveBeenCalled();
    expect(mocks.invoke).toHaveBeenCalledTimes(1);
  });
  it('still reports genuine transcription service failures', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'member-token' } } });
    mocks.invoke.mockResolvedValue({ error: new FunctionsHttpError(new Response(null, { status: 502 })) });
    expect(await transcribeVoice(audio, 'fr')).toEqual({ problem: 'voiceFailed' });
  });
  it('does not send audio without a member session', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
    expect(await transcribeVoice(audio, 'fr')).toEqual({ problem: 'signInVoice' });
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
  it('sends the member token explicitly and returns the transcript', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'member-token' } } });
    mocks.invoke.mockResolvedValue({ data: { text: ' Ouvre mon profil. ' }, error: null });
    expect(await transcribeVoice(audio, 'fr')).toEqual({ text: 'Ouvre mon profil.' });
    expect(mocks.invoke).toHaveBeenCalledWith('assistant-transcribe', expect.objectContaining({ headers: { Authorization: 'Bearer member-token' } }));
  });
  it('refreshes once after an expired session and retries with the new token', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'old-token' } } });
    mocks.refreshSession.mockResolvedValue({ data: { session: { access_token: 'new-token' } } });
    mocks.invoke.mockResolvedValueOnce({ error: new FunctionsHttpError(new Response(null, { status: 401 })) })
      .mockResolvedValueOnce({ data: { text: 'Bonjour' }, error: null });
    expect(await transcribeVoice(audio, 'fr')).toEqual({ text: 'Bonjour' });
    expect(mocks.refreshSession).toHaveBeenCalledTimes(1);
    expect(mocks.invoke).toHaveBeenLastCalledWith('assistant-transcribe', expect.objectContaining({ headers: { Authorization: 'Bearer new-token' } }));
  });
  it('does not loop when the refreshed session is also refused', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'old-token' } } });
    mocks.refreshSession.mockResolvedValue({ data: { session: { access_token: 'new-token' } } });
    mocks.invoke.mockResolvedValue({ error: new FunctionsHttpError(new Response(null, { status: 401 })) });
    expect(await transcribeVoice(audio, 'fr')).toEqual({ problem: 'signInVoice' });
    expect(mocks.invoke).toHaveBeenCalledTimes(2);
    expect(mocks.refreshSession).toHaveBeenCalledTimes(1);
  });
});