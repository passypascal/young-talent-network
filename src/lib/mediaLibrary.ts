import { supabase } from '@/integrations/supabase/client';
export function effectiveMediaType(item: { media_type: string; url: string }) {
  if (/\.(mp4|mov|webm)(\?|$)/i.test(item.url) && ['image','photo'].includes(item.media_type)) return 'video';
  return item.media_type === 'photo' ? 'image' : item.media_type;
}
export function validateMediaFile(file: File, kind: string): string | null {
  const allowed = kind === 'image' ? ['image/jpeg','image/png','image/webp'] : kind === 'audio' ? ['audio/mpeg','audio/wav','audio/x-wav','audio/flac','audio/aac','audio/ogg','audio/mp4','audio/webm'] : ['video/mp4','video/webm','video/quicktime'];
  if (!allowed.includes(file.type)) return 'mediaFormatError';
  const max = kind === 'image' ? 20 : kind === 'audio' && !/\.(flac|wav)$/i.test(file.name) ? 50 : 200;
  return file.size > max * 1024 * 1024 ? 'mediaSizeError' : null;
}
export function canChangeMediaVisibility(row: { storage_path?: string | null }, visibility: string) { return visibility === 'public' || !!row.storage_path; }
export async function resolveMedia<T extends { url?: string; audio_url?: string; cover_url?: string | null; storage_path?: string | null; cover_path?: string | null; subtitle_path?: string | null; subtitle_url?: string | null }>(row: T): Promise<T & { subtitle_url?: string }> {
  const sign = async (path: string) => { const { data,error } = await supabase.storage.from('media-private').createSignedUrl(path,3600); if(error) throw error; return data.signedUrl; };
  const out: any = { ...row };
  if (row.storage_path) out[row.audio_url !== undefined ? 'audio_url' : 'url'] = await sign(row.storage_path);
  if (row.cover_path) out.cover_url = await sign(row.cover_path);
  if (row.subtitle_path) out.subtitle_url = await sign(row.subtitle_path);
  return out;
}
export const safeMediaSearch = (value: string) => value.replace(/[,%()]/g,' ').trim().slice(0,100);
