import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import DataState from '@/components/DataState';
import { Clock, MessageCircle, Heart, UserPlus, FileText, History } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS, es, fr, pt, ru } from 'date-fns/locale';
import { useLanguage } from '@/i18n/LanguageContext';

type ActivityType = 'post' | 'comment' | 'like' | 'connection';
interface ActivityItem {
  id: string;
  type: ActivityType;
  user_id: string;
  user_name: string;
  user_avatar: string | null;
  content: string;
  created_at: string;
  link?: string;
}

const typeIcon: Record<ActivityType, React.ElementType> = { post: FileText, comment: MessageCircle, like: Heart, connection: UserPlus };
const typeColor: Record<ActivityType, string> = {
  post: 'text-primary bg-primary/10',
  comment: 'text-emerald-500 bg-emerald-500/10',
  like: 'text-rose-500 bg-rose-500/10',
  connection: 'text-violet-500 bg-violet-500/10',
};
const dateLocales = { en: enUS, fr, ru, es, ar, pt };

const ActivityHistoryWidget: React.FC = () => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'me' | 'friends'>('all');
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (requestId.current !== currentRequest) return;
      setCurrentUserId(user?.id ?? null);
      if (!user) {
        setActivities([]);
        return;
      }

      const { data: conns, error: connectionsError } = await supabase
        .from('connections')
        .select('user_id, connected_user_id')
        .eq('status', 'accepted')
        .or(`user_id.eq.${user.id},connected_user_id.eq.${user.id}`);
      if (connectionsError) throw connectionsError;

      const friendIds = (conns ?? []).map((connection) => connection.user_id === user.id ? connection.connected_user_id : connection.user_id);
      const scopeIds = [user.id, ...friendIds];
      const [postsResult, commentsResult, newConnectionsResult] = await Promise.all([
        supabase.from('posts').select('id,content,created_at,user_id,profiles!posts_user_id_fkey(name,avatar_url)').in('user_id', scopeIds).order('created_at', { ascending: false }).limit(15),
        supabase.from('comments').select('id,content,created_at,user_id,post_id,profiles(name,avatar_url)').in('user_id', scopeIds).order('created_at', { ascending: false }).limit(15),
        supabase.from('connections').select('id,created_at,user_id,connected_user_id,status').eq('status', 'accepted').or(`user_id.eq.${user.id},connected_user_id.eq.${user.id}`).order('created_at', { ascending: false }).limit(10),
      ]);
      if (postsResult.error) throw postsResult.error;
      if (commentsResult.error) throw commentsResult.error;
      if (newConnectionsResult.error) throw newConnectionsResult.error;

      const items: ActivityItem[] = [];
      (postsResult.data ?? []).forEach((post: any) => items.push({
        id: `p-${post.id}`, type: 'post', user_id: post.user_id,
        user_name: post.profiles?.name || t('activity.member'), user_avatar: post.profiles?.avatar_url || null,
        content: post.content?.slice(0, 80) || '', created_at: post.created_at, link: '/feed',
      }));
      (commentsResult.data ?? []).forEach((comment: any) => items.push({
        id: `c-${comment.id}`, type: 'comment', user_id: comment.user_id,
        user_name: comment.profiles?.name || t('activity.member'), user_avatar: comment.profiles?.avatar_url || null,
        content: comment.content?.slice(0, 80) || '', created_at: comment.created_at, link: '/feed',
      }));

      const newConnections = newConnectionsResult.data ?? [];
      const connectionUserIds = [...new Set(newConnections.flatMap((connection) => [connection.user_id, connection.connected_user_id]))];
      const { data: connectionProfiles, error: profilesError } = connectionUserIds.length
        ? await supabase.from('profiles').select('id,name,avatar_url').in('id', connectionUserIds)
        : { data: [], error: null };
      if (profilesError) throw profilesError;
      const profileMap = new Map((connectionProfiles ?? []).map((profile) => [profile.id, profile]));

      newConnections.forEach((connection) => {
        const actor = profileMap.get(connection.user_id);
        const target = profileMap.get(connection.connected_user_id);
        items.push({
          id: `cn-${connection.id}`, type: 'connection', user_id: connection.user_id,
          user_name: actor?.name || t('activity.member'), user_avatar: actor?.avatar_url || null,
          content: target?.name || t('activity.member'), created_at: connection.created_at,
          link: `/talent/${connection.connected_user_id}`,
        });
      });

      items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      if (requestId.current === currentRequest) setActivities(items.slice(0, 30));
    } catch (loadError) {
      if (requestId.current !== currentRequest) return;
      console.error('Unable to load activity history', loadError);
      setActivities([]);
      setError(loadError instanceof Error ? loadError.message : 'Unable to load activity');
    } finally {
      if (requestId.current === currentRequest) setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => void load());
    return () => {
      requestId.current += 1;
      subscription.unsubscribe();
    };
  }, [load]);

  const filtered = activities.filter((activity) => {
    if (filter === 'all') return true;
    if (filter === 'me') return activity.user_id === currentUserId;
    return activity.user_id !== currentUserId;
  });

  const emptyAction = !currentUserId ? <Button size="sm" onClick={() => navigate('/auth')}>{t('activity.signIn')}</Button> : undefined;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3 bg-gradient-to-r from-primary/5 via-transparent to-transparent">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><History className="h-4 w-4 text-primary" />{t('activity.title')}</h3>
          <div className="flex gap-1">
            {(['all', 'me', 'friends'] as const).map((value) => (
              <Button key={value} variant={filter === value ? 'default' : 'ghost'} size="sm" className="h-6 px-2 text-[10px]" onClick={() => setFilter(value)}>
                {t(`activity.${value}`)}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <DataState
          loading={loading}
          error={error}
          onRetry={() => void load()}
          empty={!loading && !error && filtered.length === 0}
          emptyTitle={!currentUserId ? t('activity.signInTitle') : t('activity.empty')}
          emptyDescription={currentUserId ? t('activity.emptyDescription') : t('activity.signInDescription')}
          action={emptyAction}
          className="m-3"
        >
          {!loading && !error && filtered.length > 0 && (
            <ScrollArea className="h-[360px]">
              <ul className="divide-y divide-border">
                {filtered.map((activity) => {
                  const Icon = typeIcon[activity.type];
                  return (
                    <li key={activity.id} onClick={() => activity.link && navigate(activity.link)} className="flex cursor-pointer items-start gap-3 px-3 py-2.5 transition-colors hover:bg-muted/50">
                      <div className="relative flex-shrink-0">
                        <Avatar className="h-9 w-9"><AvatarImage src={activity.user_avatar || ''} /><AvatarFallback className="text-xs">{activity.user_name[0]}</AvatarFallback></Avatar>
                        <div className={`absolute -bottom-1 -right-1 rounded-full border-2 border-background p-1 ${typeColor[activity.type]}`}><Icon className="h-2.5 w-2.5" /></div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs leading-snug">
                          <span className="font-semibold">{activity.user_name}</span>{' '}
                          <span className="text-muted-foreground">{t(`activity.${activity.type}Action`)}</span>{' '}
                          {activity.content && <span className="text-foreground/80">{activity.type === 'connection' ? activity.content : `"${activity.content}"`}</span>}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                          <Clock className="h-2.5 w-2.5" />{formatDistanceToNow(new Date(activity.created_at), { addSuffix: true, locale: dateLocales[language] })}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <ScrollBar />
            </ScrollArea>
          )}
        </DataState>
      </CardContent>
    </Card>
  );
};

export default ActivityHistoryWidget;
