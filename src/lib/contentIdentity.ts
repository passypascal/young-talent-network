export type PublicationIdentity = 'personal' | 'admin' | 'yat';
export interface ContentIdentity { identity: PublicationIdentity; ownerId: string | null; }
export function resolveContentOwner(actorId: string, selection: ContentIdentity, isAdmin: boolean) {
  if (selection.ownerId === '') throw new Error('Select a member first');
  if (!isAdmin && (selection.identity !== 'personal' || (selection.ownerId && selection.ownerId !== actorId))) {
    throw new Error('Only administrators can publish for another identity');
  }
  return selection.identity === 'personal' ? selection.ownerId || actorId : actorId;
}
