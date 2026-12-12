import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Briefcase } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useDashboardT } from '@/i18n/dashboard';

const OPTIONS = ['available', 'open', 'unavailable'];

/** The availability saved on the member's profile, the same value the profile and search show. */
const AvailabilityCard: React.FC<{ userId: string; availability: string | null; title?: string | null }> = ({ userId, availability, title }) => {
  const { td } = useDashboardT();
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: async (value: string) => {
      const { error } = await supabase.from('profiles').update({ availability: value }).eq('id', userId);
      if (error) throw error;
    },
    onSuccess: () => { toast.success(td('saved')); qc.invalidateQueries({ queryKey: ['talent-dashboard', userId] }); },
    onError: () => toast.error(td('saveError')),
  });
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Briefcase className="h-5 w-5 text-primary" aria-hidden="true" />
          <div>
            <Label htmlFor="availability" className="text-sm font-medium">{td('availTitle')}</Label>
            {title && <p className="text-xs text-muted-foreground">{title}</p>}
          </div>
        </div>
        <Select value={availability && OPTIONS.includes(availability) ? availability : undefined} onValueChange={(v) => save.mutate(v)} disabled={save.isPending}>
          <SelectTrigger id="availability" className="w-full sm:w-64"><SelectValue placeholder={td('notSet')} /></SelectTrigger>
          <SelectContent>
            {OPTIONS.map((o) => <SelectItem key={o} value={o}>{td(o)}</SelectItem>)}
          </SelectContent>
        </Select>
      </CardContent>
    </Card>
  );
};

export default AvailabilityCard;
