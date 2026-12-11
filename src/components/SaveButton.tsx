import React from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useSavedItems, SavedType } from '@/hooks/useSavedItems';
import { useConnectedT3 } from '@/i18n/connected3';

const SaveButton: React.FC<{ type: SavedType; id: string; title: string; link: string }> = ({ type, id, title, link }) => {
  const { userId, isSaved, toggle } = useSavedItems();
  const tr = useConnectedT3();
  const saved = isSaved(type, id);
  return (
    <Button variant="ghost" size="icon" className="min-h-11 min-w-11" aria-pressed={saved} aria-label={saved ? tr('unsave') : tr('save')}
      onClick={async () => {
        if (!userId) { toast.info(tr('signInToSave')); return; }
        try { const now = await toggle(type, id, title, link); toast.success(now ? tr('savedOk') : tr('unsavedOk')); }
        catch { toast.error(tr('error')); }
      }}>
      {saved ? <BookmarkCheck className="h-5 w-5 text-primary" /> : <Bookmark className="h-5 w-5" />}
    </Button>
  );
};
export default SaveButton;
