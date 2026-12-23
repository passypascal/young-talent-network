import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Images, Languages, Sparkles, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useWorkT } from '@/i18n/work';
import { splitList } from '@/lib/workMatching';

const db = supabase as any;
const LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'];

const CvSkills: React.FC<{ userId: string; skills: any[]; catalog: Array<{ id: string; name: string }>; languages: string[]; mediaCount: number }> = ({ userId, skills, catalog, languages, mediaCount }) => {
  const { tw } = useWorkT();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [skillId, setSkillId] = useState('');
  const [level, setLevel] = useState('intermediate');
  const [langs, setLangs] = useState('');
  useEffect(() => setLangs(languages.join(', ')), [languages]);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['work-cv', userId] });
  const fail = (error: any) => toast({ title: tw('saveError'), description: error?.message, variant: 'destructive' });
  const owned = new Set(skills.map((s) => s.skills.id));
  const available = catalog.filter((s) => !owned.has(s.id));

  const addSkill = async () => {
    if (!skillId) return;
    const { error } = await db.from('user_skills').insert({ user_id: userId, skill_id: skillId, level });
    if (error) return fail(error);
    setSkillId('');
    await refresh();
  };
  const removeSkill = async (id: string) => {
    const { error } = await db.from('user_skills').delete().eq('id', id);
    if (error) return fail(error);
    await refresh();
  };
  const saveLanguages = async () => {
    const { error } = await supabase.from('profiles').update({ languages: splitList(langs) }).eq('id', userId);
    if (error) return fail(error);
    toast({ title: tw('saved') });
    await refresh();
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="md:col-span-2">
        <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Sparkles className="h-4 w-4 text-primary" />{tw('skills')}<Badge variant="secondary">{skills.length}</Badge></CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {skills.length === 0 ? <p className="text-sm text-muted-foreground">{tw('noSkills')}</p> : (
            <ul className="flex flex-wrap gap-2">{skills.map((s) => (
              <li key={s.id}><Badge variant="outline" className="gap-1 py-1">{s.skills.name}{s.level ? ` · ${tw(`lv.${s.level}`)}` : ''}
                <button type="button" onClick={() => void removeSkill(s.id)} aria-label={`${tw('delete')} ${s.skills.name}`} className="rounded-full hover:text-destructive"><X className="h-3 w-3" /></button></Badge></li>
            ))}</ul>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[180px] flex-1 space-y-1"><Label htmlFor="cv-skill">{tw('addSkill')}</Label>
              <Select value={skillId || undefined} onValueChange={setSkillId}><SelectTrigger id="cv-skill"><SelectValue placeholder={tw('chooseSkill')} /></SelectTrigger>
                <SelectContent>{available.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select></div>
            <div className="w-40 space-y-1"><Label htmlFor="cv-skill-level">{tw('level')}</Label>
              <Select value={level} onValueChange={setLevel}><SelectTrigger id="cv-skill-level"><SelectValue /></SelectTrigger>
                <SelectContent>{LEVELS.map((l) => <SelectItem key={l} value={l}>{tw(`lv.${l}`)}</SelectItem>)}</SelectContent></Select></div>
            <Button variant="outline" disabled={!skillId} onClick={() => void addSkill()}>{tw('add')}</Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Languages className="h-4 w-4 text-primary" />{tw('languages')}</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="cv-languages">{tw('langsHint')}</Label>
          <Input id="cv-languages" value={langs} onChange={(e) => setLangs(e.target.value)} />
          <Button variant="outline" size="sm" onClick={() => void saveLanguages()}>{tw('save')}</Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Images className="h-4 w-4 text-primary" />{tw('portfolio')}</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground">{tw('portfolioCount', { n: String(mediaCount) })}</p>
          <Button asChild variant="outline" size="sm"><Link to="/profile">{tw('managePortfolio')}</Link></Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default CvSkills;
