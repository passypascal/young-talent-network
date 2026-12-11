import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Users, Calendar, GraduationCap, Briefcase, Megaphone, User } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useConnectedT2 } from '@/i18n/connected2';

/** Chips linking a post to the community / event / course / job / request / profile it refers to. */
const PostLinks: React.FC<{ postId: string; hideCommunity?: boolean }> = ({ postId, hideCommunity }) => {
  const tr = useConnectedT2();
  const { data } = useQuery({
    queryKey: ['post-links', postId],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase.from('posts').select(
        'community:communities(id,name), event:events(id,title), course:courses(id,title), job:job_postings(id,title), request:talent_requests(id,title), linked:profiles!posts_linked_profile_id_fkey(id,name)'
      ).eq('id', postId).maybeSingle();
      return data as any;
    },
  });
  if (!data) return null;
  const chips: { to: string; label: string; icon: React.ReactNode; kind: string }[] = [];
  if (data.community && !hideCommunity) chips.push({ to: `/communities/${data.community.id}`, label: data.community.name, icon: <Users className="h-3 w-3" />, kind: tr('community') });
  if (data.event) chips.push({ to: `/events?event=${data.event.id}`, label: data.event.title, icon: <Calendar className="h-3 w-3" />, kind: tr('event') });
  if (data.course) chips.push({ to: `/learning?course=${data.course.id}`, label: data.course.title, icon: <GraduationCap className="h-3 w-3" />, kind: tr('course') });
  if (data.job) chips.push({ to: `/work?job=${data.job.id}`, label: data.job.title, icon: <Briefcase className="h-3 w-3" />, kind: tr('job') });
  if (data.request) chips.push({ to: `/talent-marketplace?request=${data.request.id}`, label: data.request.title, icon: <Megaphone className="h-3 w-3" />, kind: tr('request') });
  if (data.linked) chips.push({ to: `/talent/${data.linked.id}`, label: data.linked.name, icon: <User className="h-3 w-3" />, kind: tr('profile') });
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {chips.map(c => (
        <Link key={c.to} to={c.to} className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-1 text-xs hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {c.icon}<span className="text-muted-foreground">{c.kind}:</span><span className="font-medium truncate max-w-[180px]">{c.label}</span>
        </Link>
      ))}
    </div>
  );
};
export default PostLinks;
