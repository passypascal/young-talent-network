export function imageUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return url.href;
  } catch { return null; }
}

export function mediaKind(value: string): 'image' | 'video' | 'document' {
  let path = value;
  try { path = new URL(value).pathname; } catch { /* Local preview */ }
  if (/\.(mp4|webm|mov|avi)$/i.test(path)) return 'video';
  if (/\.(pdf|doc|docx)$/i.test(path)) return 'document';
  return 'image';
}

export function mergeMedia(existing: string[], added: string[]): string[] {
  return Array.from(new Set([...existing, ...added]));
}
