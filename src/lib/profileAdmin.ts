import { z } from 'zod';

/** Rules of the administration's profile space: validation, preview of changes, uploads and restoration. */

export const PROFILE_FORM_FIELDS = [
  'name', 'professional_title', 'bio', 'about_me', 'country', 'city', 'location', 'website', 'birthday',
  'languages', 'availability', 'talent_level', 'sport_type', 'phone',
] as const;
export type ProfileFormField = (typeof PROFILE_FORM_FIELDS)[number];
export type ProfileForm = Record<ProfileFormField, string>;

const optional = (max: number) => z.string().trim().max(max, 'errTooLong');

export const profileFormSchema = z.object({
  name: z.string().trim().min(2, 'errNameShort').max(100, 'errTooLong'),
  professional_title: optional(120),
  bio: optional(500),
  about_me: optional(3000),
  country: optional(80),
  city: optional(80),
  location: optional(200),
  website: optional(255).refine((v) => v === '' || /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v), 'errWebsite'),
  birthday: z.string().trim().refine((v) => v === '' || (/^\d{4}-\d{2}-\d{2}$/.test(v) && v >= '1900-01-01' && v <= new Date().toISOString().slice(0, 10)), 'errBirthday'),
  languages: optional(300),
  availability: optional(80),
  talent_level: optional(80),
  sport_type: optional(80),
  phone: z.string().trim().refine((v) => v === '' || /^\+?[0-9 ().-]{6,20}$/.test(v), 'errPhone'),
});

export const profileToForm = (profile: Record<string, any> | null | undefined): ProfileForm =>
  Object.fromEntries(PROFILE_FORM_FIELDS.map((f) => [f, f === 'languages' ? (profile?.languages ?? []).join(', ') : profile?.[f] ?? ''])) as ProfileForm;

/** Validates the form. Returns the row to store, or one error key per invalid field. */
export function validateProfileForm(form: ProfileForm): { values?: Record<string, any>; errors: Partial<Record<ProfileFormField, string>> } {
  const parsed = profileFormSchema.safeParse(form);
  if (!parsed.success) {
    const errors: Partial<Record<ProfileFormField, string>> = {};
    parsed.error.issues.forEach((i) => { const key = i.path[0] as ProfileFormField; if (!errors[key]) errors[key] = i.message; });
    return { errors };
  }
  const values: Record<string, any> = {};
  PROFILE_FORM_FIELDS.forEach((f) => {
    const v = parsed.data[f];
    values[f] = f === 'languages' ? Array.from(new Set(v.split(',').map((x) => x.trim()).filter(Boolean))) : v === '' ? null : v;
  });
  return { values, errors: {} };
}

export interface FieldChange { field: string; from: any; to: any }
const same = (a: any, b: any) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null) || ((a ?? '') === '' && (b ?? '') === '') || (Array.isArray(a) && a.length === 0 && b == null) || (Array.isArray(b) && b.length === 0 && a == null);

/** The fields that really change between the stored row and the edited one. */
export const diffFields = (before: Record<string, any> | null | undefined, after: Record<string, any>): FieldChange[] =>
  Object.keys(after).filter((k) => !same(before?.[k], after[k])).map((k) => ({ field: k, from: before?.[k] ?? null, to: after[k] ?? null }));

export type UploadKind = 'photo' | 'document';
const UPLOAD_RULES: Record<UploadKind, { maxMb: number; types: string[]; extensions: string[] }> = {
  photo: { maxMb: 5, types: ['image/jpeg', 'image/png', 'image/webp'], extensions: ['jpg', 'jpeg', 'png', 'webp'] },
  document: {
    maxMb: 10,
    types: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png'],
    extensions: ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png'],
  },
};
export const uploadAccept = (kind: UploadKind) => UPLOAD_RULES[kind].extensions.map((e) => `.${e}`).join(',');
export const uploadMaxMb = (kind: UploadKind) => UPLOAD_RULES[kind].maxMb;

/** Returns null when the file is accepted, otherwise the key of the message to show. */
export function validateUpload(kind: UploadKind, file: { name: string; type: string; size: number }): 'errFileEmpty' | 'errFileType' | 'errFileSize' | null {
  const rule = UPLOAD_RULES[kind];
  const extension = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : '';
  if (file.size === 0) return 'errFileEmpty';
  if (!rule.extensions.includes(extension) || (file.type !== '' && !rule.types.includes(file.type))) return 'errFileType';
  if (file.size > rule.maxMb * 1024 * 1024) return 'errFileSize';
  return null;
}

export const mediaTypeForFile = (file: { name: string; type: string }) =>
  file.type.startsWith('image/') ? 'image' : /\.pdf$/i.test(file.name) ? 'pdf' : 'document';

export interface HistoryEntry {
  id: string; profile_id: string; actor_id: string | null; actor_role: string; section: string; item_id: string | null;
  action: 'insert' | 'update' | 'delete'; changed_fields: string[]; before: Record<string, any> | null; after: Record<string, any> | null; created_at: string;
}

export const RESTORABLE_SECTIONS = ['profiles', 'talent_experiences', 'talent_education', 'talent_achievements', 'talent_resumes', 'talent_media'];
/** Never written back by a restoration: identity, ownership, private contact data and values the platform computes. */
const NEVER_RESTORED = ['id', 'user_id', 'created_at', 'updated_at', 'email', 'phone', 'platform_rating', 'rating_count', 'user_type'];

export type RestorePlan =
  | { kind: 'update'; table: string; id: string; values: Record<string, any> }
  | { kind: 'insert'; table: string; values: Record<string, any> }
  | { kind: 'none' };

/**
 * What restoring a history entry would write. A modification goes back to the earlier values of the fields it changed,
 * a deletion is put back as it was, and an addition cannot be restored (there was nothing before it).
 */
export function restorePlan(entry: HistoryEntry): RestorePlan {
  if (!RESTORABLE_SECTIONS.includes(entry.section) || !entry.before) return { kind: 'none' };
  if (entry.action === 'update') {
    const id = entry.item_id ?? entry.before.id;
    const values = Object.fromEntries(entry.changed_fields.filter((f) => !NEVER_RESTORED.includes(f) && f in entry.before!).map((f) => [f, entry.before![f]]));
    return id && Object.keys(values).length ? { kind: 'update', table: entry.section, id, values } : { kind: 'none' };
  }
  if (entry.action === 'delete' && entry.section !== 'profiles') {
    const { updated_at: _u, ...values } = entry.before;
    return { kind: 'insert', table: entry.section, values };
  }
  return { kind: 'none' };
}
