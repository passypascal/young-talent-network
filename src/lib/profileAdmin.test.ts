import { describe, expect, it } from 'vitest';
import { diffFields, profileToForm, restorePlan, validateProfileForm, validateUpload, type HistoryEntry } from './profileAdmin';

const entry = (over: Partial<HistoryEntry>): HistoryEntry => ({
  id: 'h1', profile_id: 'p1', actor_id: 'a1', actor_role: 'super_admin', section: 'profiles', item_id: 'p1',
  action: 'update', changed_fields: [], before: null, after: null, created_at: '2026-12-23T10:00:00Z', ...over,
});

describe('profile form validation', () => {
  const base = profileToForm({ name: 'Awa Diallo', languages: ['fr', 'en'] });

  it('requires a name of at least two characters', () => {
    expect(validateProfileForm({ ...base, name: ' A ' }).errors.name).toBe('errNameShort');
  });
  it('rejects a website without http(s), a future birthday and a malformed phone', () => {
    const { errors } = validateProfileForm({ ...base, website: 'monsite', birthday: '2999-01-01', phone: 'abc' });
    expect(errors).toEqual({ website: 'errWebsite', birthday: 'errBirthday', phone: 'errPhone' });
  });
  it('stores empty fields as null and languages as a list without duplicates', () => {
    const { values } = validateProfileForm({ ...base, bio: '  ', languages: 'fr, en, fr ,' });
    expect(values?.bio).toBeNull();
    expect(values?.languages).toEqual(['fr', 'en']);
  });
});

describe('preview of changes', () => {
  it('lists only the fields that really change', () => {
    const changes = diffFields({ name: 'Awa', bio: null, languages: ['fr'] }, { name: 'Awa Diallo', bio: null, languages: ['fr'] });
    expect(changes).toEqual([{ field: 'name', from: 'Awa', to: 'Awa Diallo' }]);
  });
  it('treats empty text, null and an empty list as the same value', () => {
    expect(diffFields({ bio: '', languages: null }, { bio: null, languages: [] })).toEqual([]);
  });
});

describe('uploads', () => {
  it('accepts a 2 MB JPEG photo and refuses a PDF as photo', () => {
    expect(validateUpload('photo', { name: 'a.jpg', type: 'image/jpeg', size: 2 * 1024 * 1024 })).toBeNull();
    expect(validateUpload('photo', { name: 'cv.pdf', type: 'application/pdf', size: 1000 })).toBe('errFileType');
  });
  it('refuses a photo over 5 MB and a document over 10 MB', () => {
    expect(validateUpload('photo', { name: 'a.png', type: 'image/png', size: 5 * 1024 * 1024 + 1 })).toBe('errFileSize');
    expect(validateUpload('document', { name: 'cv.pdf', type: 'application/pdf', size: 10 * 1024 * 1024 + 1 })).toBe('errFileSize');
  });
  it('refuses an empty file and an executable renamed as PDF type', () => {
    expect(validateUpload('document', { name: 'cv.pdf', type: 'application/pdf', size: 0 })).toBe('errFileEmpty');
    expect(validateUpload('document', { name: 'tool.exe', type: 'application/pdf', size: 10 })).toBe('errFileType');
  });
});

describe('restoration', () => {
  it('puts back the earlier values of the modified fields only', () => {
    const plan = restorePlan(entry({ changed_fields: ['bio', 'name'], before: { id: 'p1', name: 'Awa', bio: 'Old', city: 'Dakar' }, after: { id: 'p1', name: 'X', bio: 'New', city: 'Dakar' } }));
    expect(plan).toEqual({ kind: 'update', table: 'profiles', id: 'p1', values: { bio: 'Old', name: 'Awa' } });
  });
  it('never writes back private contact data, the account type or the owner', () => {
    expect(restorePlan(entry({ changed_fields: ['email', 'phone', 'user_type', 'user_id'], before: { id: 'p1', user_type: 'talent' } }))).toEqual({ kind: 'none' });
  });
  it('re-creates a deleted CV item as it was', () => {
    const before = { id: 'e1', user_id: 'p1', title: 'Coach', updated_at: 'x' };
    expect(restorePlan(entry({ section: 'talent_experiences', item_id: 'e1', action: 'delete', before }))).toEqual({ kind: 'insert', table: 'talent_experiences', values: { id: 'e1', user_id: 'p1', title: 'Coach' } });
  });
  it('cannot restore an addition or an unknown section', () => {
    expect(restorePlan(entry({ section: 'talent_media', action: 'insert', after: { id: 'm1' } }))).toEqual({ kind: 'none' });
    expect(restorePlan(entry({ section: 'user_roles', changed_fields: ['role'], before: { id: 'r1', role: 'user' } }))).toEqual({ kind: 'none' });
  });
});
