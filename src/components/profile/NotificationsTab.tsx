import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import GlassMorphism from '@/components/GlassMorphism';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Bell, MessageSquare, UserPlus, Calendar, Trophy, Heart, Check, Users, Briefcase, GraduationCap, Trash2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDistanceToNow } from 'date-fns';
import { fr, enUS, ru, es, ar, pt } from 'date-fns/locale';
import { useNotifications, AppNotification } from '@/hooks/useNotifications';
import { useConnectedT } from '@/i18n/connected';
import { useLanguage } from '@/i18n/LanguageContext';
import NotificationPreferences from '@/components/NotificationPreferences';
import { useConnectedT3 } from '@/i18n/connected3';
import { Settings } from 'lucide-react';

const locales: Record<string, any> = { fr, en: enUS, ru, es, ar, pt };

const getIcon = (type: string) => {
  switch (type) {
    case 'message': return <MessageSquare className="h-5 w-5 text-primary" />;
    case 'friend': case 'connection': return <UserPlus className="h-5 w-5 text-primary" />;
    case 'event': return <Calendar className="h-5 w-5 text-primary" />;
    case 'community': return <Users className="h-5 w-5 text-primary" />;
    case 'opportunity': return <Briefcase className="h-5 w-5 text-primary" />;
    case 'course': return <GraduationCap className="h-5 w-5 text-primary" />;
    case 'achievement': case 'badge': return <Trophy className="h-5 w-5 text-primary" />;
    case 'like': case 'comment': return <Heart className="h-5 w-5 text-primary" />;
    default: return <Bell className="h-5 w-5 text-muted-foreground" />;
  }
};

const GROUPS: { key: string; types: string[] }[] = [
  { key: 'connections', types: ['connection', 'friend'] },
  { key: 'communities', types: ['community'] },
  { key: 'events', types: ['event'] },
  { key: 'courses', types: ['course'] },
  { key: 'opportunities', types: ['opportunity'] },
  { key: 'reactions', types: ['like', 'comment'] },
  { key: 'messages', types: ['message'] },
];

const NotificationsTab: React.FC = () => {
  const t3 = useConnectedT3();
  const [showPrefs, setShowPrefs] = React.useState(false);
  const { userId, items, loading, isError, retry, unreadCount, markRead, markAllRead, remove } = useNotifications();
  const tr = useConnectedT();
  const { language } = useLanguage();
  const navigate = useNavigate();

  const open = async (n: AppNotification) => {
    if (!n.read) await markRead(n.id);
    if (n.link?.startsWith('/')) navigate(n.link);
  };

  const renderList = (list: AppNotification[], emptyLabel: string) =>
    list.length === 0 ? (
      <div className="text-center py-12 text-muted-foreground">
        <Bell className="h-10 w-10 mx-auto mb-3 opacity-30" aria-hidden />
        <p>{emptyLabel}</p>
      </div>
    ) : (
      <ul className="space-y-2">
        {list.map(n => (
          <li key={n.id}>
            <Card className={n.read ? 'opacity-70' : 'border-primary/40'}>
              <CardContent className="p-3 flex items-start gap-3">
                <button type="button" onClick={() => open(n)} className="flex flex-1 min-w-0 items-start gap-3 text-left">
                  <span className="mt-0.5">{getIcon(n.type)}</span>
                  <span className="flex-1 min-w-0">
                    <span className={`block text-sm ${n.read ? '' : 'font-semibold'}`}>{n.title}</span>
                    {n.message && <span className="block text-xs text-muted-foreground mt-0.5">{n.message}</span>}
                    <span className="block text-[10px] text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: locales[language] ?? enUS })}
                    </span>
                  </span>
                </button>
                {!n.read && (
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => markRead(n.id)} aria-label={tr('markAll')}>
                    <Check className="h-4 w-4" />
                  </Button>
                )}
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => remove(n.id)} aria-label={tr('delete')}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    );

  return (
    <GlassMorphism className="p-4 sm:p-6">
      <div className="flex justify-between items-center mb-6 gap-2">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5" aria-hidden />
          <h1 className="text-xl font-bold">{tr('notifications')}</h1>
          {unreadCount > 0 && <span className="bg-destructive text-destructive-foreground text-xs rounded-full px-2 py-0.5">{unreadCount}</span>}
        </div>
        <div className="flex gap-2">
          {unreadCount > 0 && <Button size="sm" variant="outline" onClick={markAllRead}>{tr('markAll')}</Button>}
          {userId && <Button size="sm" variant="ghost" aria-expanded={showPrefs} onClick={() => setShowPrefs(v => !v)}><Settings className="h-4 w-4 mr-1" />{t3('prefs')}</Button>}
        </div>
      </div>

      {userId && showPrefs && <div className="mb-6"><NotificationPreferences userId={userId} /></div>}
      {!userId ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">{tr('signIn')}</p>
          <Button asChild><Link to="/auth">{tr('open')}</Link></Button>
        </div>
      ) : isError ? (
        <div className="text-center py-12 space-y-3"><p className="text-destructive">{t3('loadError')}</p><Button variant="outline" onClick={retry}>{t3('retry')}</Button></div>
      ) : loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      ) : (
        <Tabs defaultValue="all">
          <TabsList className="mb-4 flex-wrap h-auto">
            <TabsTrigger value="all">{tr('all')}</TabsTrigger>
            <TabsTrigger value="unread">{tr('unread')} ({unreadCount})</TabsTrigger>
            {GROUPS.map(g => <TabsTrigger key={g.key} value={g.key}>{tr(g.key)}</TabsTrigger>)}
          </TabsList>
          <TabsContent value="all">{renderList(items, tr('empty'))}</TabsContent>
          <TabsContent value="unread">{renderList(items.filter(n => !n.read), tr('upToDate'))}</TabsContent>
          {GROUPS.map(g => (
            <TabsContent key={g.key} value={g.key}>{renderList(items.filter(n => g.types.includes(n.type)), tr('empty'))}</TabsContent>
          ))}
        </Tabs>
      )}
    </GlassMorphism>
  );
};

export default NotificationsTab;
