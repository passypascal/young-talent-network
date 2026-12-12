import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/i18n/LanguageContext';
import { Loader2, Plus } from 'lucide-react';

interface QuickCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: 'post' | 'event' | 'job' | 'course' | 'page';
  onCreated?: () => void;
}

export const QuickCreateDialog = ({ open, onOpenChange, type, onCreated }: QuickCreateDialogProps) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleCreate = async () => {
    if (loading) return;
    if (type !== 'post' && !title.trim()) {
      toast({ title: t('quickCreate.titleRequired'), variant: 'destructive' });
      return;
    }
    if (type === 'post' && !content.trim()) {
      toast({ title: t('quickCreate.contentRequired'), variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({ title: t('quickCreate.signInRequired') });
        onOpenChange(false);
        navigate('/auth');
        return;
      }
      if (!window.confirm(t('quickCreate.confirm'))) return;

      let error: { message: string } | null = null;
      switch (type) {
        case 'post': {
          const result = await supabase.from('posts').insert({ content: content.trim(), user_id: user.id });
          error = result.error;
          break;
        }
        case 'page': {
          const result = await supabase.from('user_pages').insert({ title: title.trim(), content: content.trim(), category, user_id: user.id });
          error = result.error;
          break;
        }
        case 'event': {
          const result = await supabase.from('events').insert({
            title: title.trim(),
            description: content.trim(),
            start_date: new Date().toISOString(),
            end_date: new Date(Date.now() + 3600000).toISOString(),
            organizer_id: user.id,
          });
          error = result.error;
          break;
        }
        case 'job': {
          const result = await supabase.from('job_postings').insert({
            title: title.trim(),
            description: content.trim(),
            organization_id: user.id,
            status: 'open',
          });
          error = result.error;
          break;
        }
        case 'course': {
          const result = await supabase.from('courses').insert({
            title: title.trim(),
            description: content.trim(),
            instructor_id: user.id,
          });
          error = result.error;
          break;
        }
      }
      if (error) throw error;

      toast({ title: t('quickCreate.success'), description: t(`quickCreate.${type}Created`) });
      onOpenChange(false);
      setTitle('');
      setContent('');
      setCategory('');
      onCreated?.();
    } catch (error: unknown) {
      toast({
        title: t('common.loadError'),
        description: error instanceof Error ? error.message : t('quickCreate.failed'),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            {t(`quickCreate.${type}`)}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {type !== 'post' && (
            <Input
              aria-label={t('quickCreate.title')}
              placeholder={t('quickCreate.title')}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              disabled={loading}
            />
          )}

          <Textarea
            aria-label={t('quickCreate.description')}
            placeholder={t(type === 'post' ? 'quickCreate.postPlaceholder' : 'quickCreate.description')}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            rows={4}
            disabled={loading}
          />

          {type === 'page' && (
            <Select value={category} onValueChange={setCategory} disabled={loading}>
              <SelectTrigger>
                <SelectValue placeholder={t('quickCreate.category')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="work">YAT Work</SelectItem>
                <SelectItem value="learning">YAT Learning</SelectItem>
                <SelectItem value="events">YAT Events</SelectItem>
                <SelectItem value="other">{t('quickCreate.other')}</SelectItem>
              </SelectContent>
            </Select>
          )}

          <Button onClick={handleCreate} disabled={loading} className="w-full gap-2">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? t('quickCreate.creating') : t('common.create')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
