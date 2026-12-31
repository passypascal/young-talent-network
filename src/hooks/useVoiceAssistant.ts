import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

export type VoicePhase = 'idle' | 'listening' | 'transcribing';
export type VoiceProblem = 'voiceUnsupported' | 'voiceDenied' | 'voiceEmpty' | 'voiceFailed' | 'voiceAudioFailed' | 'signInVoice';

const SPEECH_LEVEL = 0.035;   // above this the member is talking
const SILENCE_MS = 1600;      // pause that ends a request
const NO_SPEECH_MS = 8000;    // give up when nothing is heard
const MAX_MS = 30000;
const SPEAK_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/assistant-speak`;
const LOCALES: Record<string, string> = { en: 'en-US', fr: 'fr-FR', ru: 'ru-RU', es: 'es-ES', ar: 'ar-SA', pt: 'pt-PT' };

// One reply plays at a time, and keeps playing when the assistant sends the member to another page.
let playing: HTMLAudioElement | null = null;
let playingUrl: string | null = null;
let speakToken = 0; // a newer reply or a stop cancels a reply still being prepared
// Shared by every assistant window, so a reply started on one page can be stopped on the next.
let voiceState = { speaking: false, paused: false };
const listeners = new Set<() => void>();
function setVoice(next: Partial<typeof voiceState>) { voiceState = { ...voiceState, ...next }; listeners.forEach(l => l()); }
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
function silence() {
  speakToken += 1;
  if (voiceState.speaking || voiceState.paused) setVoice({ speaking: false, paused: false });
  if (playing) { playing.pause(); playing = null; }
  if (playingUrl) { URL.revokeObjectURL(playingUrl); playingUrl = null; }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}
export function plainSpeech(text: string) {
  return text.replace(/```[\s\S]*?```/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 1500);
}

export async function transcribeVoice(blob: Blob, language: string) {
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !session?.access_token) return { problem: 'signInVoice' as const };
  const form = new FormData();
  form.append('audio', new File([blob], blob.type.includes('mp4') ? 'voice.mp4' : 'voice.webm', { type: blob.type || 'audio/webm' }));
  form.append('language', language);
  const invoke = (token: string) => supabase.functions.invoke('assistant-transcribe', {
    body: form, headers: { Authorization: `Bearer ${token}` },
  });
  let result = await invoke(session.access_token);
  if (result.error instanceof FunctionsHttpError && result.error.context.status === 401) {
    const { data, error } = await supabase.auth.refreshSession();
    if (error || !data.session?.access_token) return { problem: 'signInVoice' as const };
    result = await invoke(data.session.access_token);
  }
  if (result.error) {
    const status = result.error instanceof FunctionsHttpError ? result.error.context.status : 0;
    return { problem: (status === 422 ? 'voiceEmpty' : status === 401 ? 'signInVoice' : 'voiceFailed') as VoiceProblem };
  }
  const text = typeof result.data?.text === 'string' ? result.data.text.trim() : '';
  return text ? { text } : { problem: 'voiceEmpty' as const };
}

export function useVoiceAssistant(language: string, onTranscript: (text: string) => void, onProblem: (problem: VoiceProblem) => void) {
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [level, setLevel] = useState(0);
  const { speaking, paused } = useSyncExternalStore(subscribe, () => voiceState);
  const session = useRef<{ recorder: MediaRecorder; stream: MediaStream; audio: AudioContext; frame: number; discard: boolean } | null>(null);
  const callbacks = useRef({ onTranscript, onProblem });
  callbacks.current = { onTranscript, onProblem };

  const release = useCallback(() => {
    const s = session.current; if (!s) return;
    cancelAnimationFrame(s.frame); s.stream.getTracks().forEach(track => track.stop()); void s.audio.close().catch(() => undefined);
    session.current = null; setLevel(0);
  }, []);
  const stopSpeaking = useCallback(() => silence(), []);
  const pauseSpeaking = useCallback(() => { if (playing) playing.pause(); else if ('speechSynthesis' in window) window.speechSynthesis.pause(); setVoice({ paused: true }); }, []);
  const resumeSpeaking = useCallback(() => { if (playing) void playing.play(); else if ('speechSynthesis' in window) window.speechSynthesis.resume(); setVoice({ paused: false }); }, []);

  const transcribe = useCallback(async (blob: Blob) => {
    setPhase('transcribing');
    try {
      const result = await transcribeVoice(blob, language);
      if (result.problem) callbacks.current.onProblem(result.problem);
      else callbacks.current.onTranscript(result.text);
    } catch { callbacks.current.onProblem('voiceFailed'); } finally { setPhase('idle'); }
  }, [language]);

  const start = useCallback(async () => {
    if (session.current) return;
    stopSpeaking(); // speaking over the assistant interrupts it
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.access_token) { callbacks.current.onProblem('signInVoice'); return; }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { callbacks.current.onProblem('voiceUnsupported'); return; }
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { callbacks.current.onProblem(e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'voiceDenied' : 'voiceUnsupported'); return; }
    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    const audio = new AudioContext();
    const analyser = audio.createAnalyser(); analyser.fftSize = 1024;
    audio.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const current = { recorder, stream, audio, frame: 0, discard: false };
    session.current = current;
    const began = performance.now(); let heard = false; let lastVoice = began; let lastPaint = 0;
    const watch = () => {
      analyser.getFloatTimeDomainData(samples);
      let sum = 0; for (const v of samples) sum += v * v;
      const rms = Math.sqrt(sum / samples.length); const now = performance.now();
      if (rms > SPEECH_LEVEL) { heard = true; lastVoice = now; }
      if (now - lastPaint > 80) { lastPaint = now; setLevel(Math.min(1, rms * 8)); }
      if (!heard && now - began > NO_SPEECH_MS) { current.discard = true; recorder.stop(); callbacks.current.onProblem('voiceEmpty'); return; }
      if ((heard && now - lastVoice > SILENCE_MS) || now - began > MAX_MS) { recorder.stop(); return; }
      current.frame = requestAnimationFrame(watch);
    };
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      const discard = current.discard; release();
      if (discard) { setPhase('idle'); return; }
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      if (blob.size < 1024) { setPhase('idle'); callbacks.current.onProblem('voiceEmpty'); return; }
      void transcribe(blob);
    };
    recorder.start(); setPhase('listening'); current.frame = requestAnimationFrame(watch);
  }, [release, stopSpeaking, transcribe]);

  const stop = useCallback(() => { const s = session.current; if (s && s.recorder.state !== 'inactive') s.recorder.stop(); }, []);
  const cancel = useCallback(() => { const s = session.current; if (s) { s.discard = true; if (s.recorder.state !== 'inactive') s.recorder.stop(); } }, []);

  const speak = useCallback(async (raw: string) => {
    const text = plainSpeech(raw); if (!text) return;
    silence(); const token = speakToken; setVoice({ speaking: true, paused: false });
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error('signed out');
      const response = await fetch(SPEAK_URL, { method: 'POST', body: JSON.stringify({ text }),
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY } });
      if (!response.ok) throw new Error('speech unavailable');
      const blob = await response.blob();
      if (token !== speakToken) return;
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url); playing = audio; playingUrl = url;
      const done = () => { if (playing === audio) silence(); };
      audio.onended = done; audio.onerror = done;
      await audio.play();
    } catch {
      if (token !== speakToken) return;
      // The device's own voice reads the reply when the audio service cannot.
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text); utterance.lang = LOCALES[language] ?? 'en-US';
        const end = () => { if (token === speakToken) setVoice({ speaking: false, paused: false }); };
        utterance.onend = end; utterance.onerror = end;
        window.speechSynthesis.speak(utterance);
      } else { setVoice({ speaking: false, paused: false }); callbacks.current.onProblem('voiceAudioFailed'); }
    }
  }, [language]);

  useEffect(() => () => { const s = session.current; if (s) { s.discard = true; if (s.recorder.state !== 'inactive') s.recorder.stop(); } }, []);
  return { phase, level, speaking, paused, start, stop, cancel, speak, stopSpeaking, pauseSpeaking, resumeSpeaking };
}
