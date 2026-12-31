import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Send, X, Loader2, Search, UserRound, Navigation, FilePlus, ShoppingBag, Calendar, RotateCcw, Check, Mic, Square, Volume2, VolumeX, Pause, Play, History, ArrowLeft, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PostCreationDialog } from '@/components/PostCreationDialog';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/i18n/LanguageContext';
import { useConnectedT } from '@/i18n/connected';
import { useVoiceAssistant } from '@/hooks/useVoiceAssistant';
import { toast } from 'sonner';
import { allowedCompanionPaths, allStaffPaths, companionProposalSchema, needsConfirmation, searchPath, validateProfileProposal } from '../../../supabase/functions/_shared/companionActions';
import avatar from '@/assets/yat-assistant.asset.json';
import type { CompanionProposal } from '../../../supabase/functions/_shared/companionActions';

type Proposal = CompanionProposal;
type ActionState = 'pending' | 'done' | 'cancelled' | 'failed';
type Message = { role: 'user' | 'assistant'; content: string; proposal?: Proposal; state?: ActionState; spoken?: boolean };
type LogStatus = 'done' | 'failed' | 'cancelled' | 'denied' | 'unavailable';

// The conversation is shared by the floating window and the Assistant page, and survives a page opened on command.
let conversation: Message[] = [];
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const setConversation = (next: Message[]) => { conversation = next; listeners.forEach(l => l()); };
const CONSENT_KEY = 'yat-voice-consent';
const MUTED_KEY = 'yat-voice-muted';
const knownPaths = [...allowedCompanionPaths, ...allStaffPaths];
const statusKey: Record<LogStatus, string> = { done: 'statusDone', failed: 'statusFailed', cancelled: 'statusCancelled', denied: 'statusDenied', unavailable: 'statusUnavailable' };

export const AIAssistantChat = ({ fullPage = false }: { fullPage?: boolean }) => {
  const messages = useSyncExternalStore(subscribe, () => conversation);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'chat' | 'history'>('chat');
  const [input, setInput] = useState(''); const [loading, setLoading] = useState(false);
  const [executing, setExecuting] = useState(false); const [failedText, setFailedText] = useState<string | null>(null);
  const [postDraft, setPostDraft] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [consentOpen, setConsentOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [muted, setMuted] = useState(() => localStorage.getItem(MUTED_KEY) === '1');
  const endRef = useRef<HTMLDivElement>(null); const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate(); const location = useLocation(); const qc = useQueryClient();
  const { language } = useLanguage(); const t = useConnectedT();

  const voice = useVoiceAssistant(language, text => { void send(text, { spoken: true }); }, problem => setNotice(t(problem)));
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [messages, loading, voice.phase]);

  const history = useQuery({
    queryKey: ['assistant-history'], enabled: view === 'history',
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return [];
      const { data, error } = await supabase.from('assistant_action_log').select('id,action,detail,status,result_path,created_at')
        .eq('user_id', session.user.id).order('created_at', { ascending: false }).order('id').limit(50);
      if (error) throw error;
      return data;
    },
  });
  const log = async (action: Proposal['action'], status: LogStatus, detail: string, path?: string) => {
    if (action === 'none') return;
    const { error } = await supabase.from('assistant_action_log').insert({ action, status, detail: detail.trim().slice(0, 300), result_path: path ?? null });
    if (error) console.warn('assistant history not saved'); else void qc.invalidateQueries({ queryKey: ['assistant-history'] });
  };
  const leave = (path: string) => { navigate(path); if (!fullPage) setOpen(false); };

  const send = async (text = input, options: { retry?: boolean; spoken?: boolean } = {}) => {
    const request = text.trim();
    if (!request || loading) return;
    const next = options.retry ? conversation : [...conversation, { role: 'user' as const, content: request, spoken: options.spoken }];
    setConversation(next); setInput(''); setLoading(true); setFailedText(null); setNotice(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate('/auth'); throw new Error('signed out'); }
      const { data, error } = await supabase.functions.invoke('assistant-companion', { headers: { Authorization: `Bearer ${session.access_token}` }, body: {
        messages: next.slice(-20).map(({ role, content }) => ({ role, content })), language, page: location.pathname, voice: !!options.spoken,
      } });
      if (error) throw error;
      const proposal = companionProposalSchema.parse(data);
      const waits = needsConfirmation(proposal.action);
      setConversation([...next, { role: 'assistant', content: proposal.reply, proposal, state: waits ? 'pending' : undefined }]);
      if (options.spoken && !muted) void voice.speak(proposal.reply);
      // Opening a page, searching and showing figures happen at once; anything that changes or publishes waits for Confirm.
      if (proposal.denied) await log('unavailable', 'denied', request);
      else if (proposal.action === 'unavailable') await log('unavailable', 'unavailable', request);
      else if (proposal.action === 'admin_stats') await log('admin_stats', 'done', request, '/admin');
      else if (proposal.action === 'navigate' && knownPaths.includes(proposal.path)) { await log('navigate', 'done', request, proposal.path); leave(proposal.path); }
      else if (proposal.action === 'search' && proposal.query.trim()) { const path = searchPath(proposal.target, proposal.query); await log('search', 'done', proposal.query, path); leave(path); }
    } catch {
      setFailedText(request); setInput(request); toast.error(t('assistantFailed'));
    } finally { setLoading(false); }
  };

  const settle = (index: number, state: ActionState) => setConversation(conversation.map((m, i) => i === index ? { ...m, state } : m));
  const execute = async (proposal: Proposal, index: number) => {
    if (executing) return;
    setExecuting(true);
    const detail = proposal.draft || proposal.patch.map(p => p.field).join(', ');
    try {
      if (proposal.action === 'update_profile') {
        const patch = validateProfileProposal(proposal.patch);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Sign in required');
        const { data, error } = await supabase.from('profiles').update(patch).eq('id', user.id).select('id').single();
        if (error || !data) throw error || new Error('Update failed');
        await qc.invalidateQueries(); toast.success(t('profileUpdated'));
        await log('update_profile', 'done', detail, '/profile');
      } else if (proposal.action === 'compose_post') {
        setPostDraft(proposal.draft); toast.info(t('draftReady')); await log('compose_post', 'done', detail, '/feed');
      } else if (proposal.action === 'compose_product' || proposal.action === 'compose_event') {
        const kind = proposal.action === 'compose_product' ? 'product' : 'event';
        sessionStorage.setItem(`yat-companion-${kind}`, proposal.draft);
        const path = kind === 'product' ? '/marketplace' : '/events';
        toast.info(t('draftReady')); await log(proposal.action, 'done', detail, path);
        leave(`${path}?compose=1`);
      }
      settle(index, 'done');
    } catch { settle(index, 'failed'); await log(proposal.action, 'failed', detail); toast.error(t('assistantFailed')); } finally { setExecuting(false); }
  };
  const decline = async (proposal: Proposal, index: number) => {
    settle(index, 'cancelled');
    await log(proposal.action, 'cancelled', proposal.draft || proposal.patch.map(p => p.field).join(', '));
  };

  const askMicrophone = () => {
    setNotice(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { setNotice(t('voiceUnsupported')); return; }
    if (localStorage.getItem(CONSENT_KEY) === '1') void voice.start(); else setConsentOpen(true);
  };
  const toggleMuted = () => { const value = !muted; setMuted(value); localStorage.setItem(MUTED_KEY, value ? '1' : '0'); if (value) voice.stopSpeaking(); };
  const clearHistory = async () => {
    setConfirmClear(false);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    const { error } = await supabase.from('assistant_action_log').delete().eq('user_id', session.user.id);
    if (error) { toast.error(t('historyError')); return; }
    voice.stopSpeaking(); setConversation([]); await qc.invalidateQueries({ queryKey: ['assistant-history'] }); toast.success(t('historyCleared'));
  };

  const quick = [{ key: 'navigateAction', icon: Navigation }, { key: 'profileAction', icon: UserRound }, { key: 'searchAction', icon: Search }, { key: 'postAction', icon: FilePlus }, { key: 'productAction', icon: ShoppingBag }, { key: 'eventAction', icon: Calendar }];
  const headerButton = 'text-white hover:bg-white/10 hover:text-white h-9 w-9';

  const chat = <>
    <ScrollArea className="flex-1 min-h-0 p-3">
      {messages.length === 0 && <div className="space-y-4 pb-3"><img src={avatar.url} alt="YAT AI" className="h-24 w-24 object-cover rounded-full mx-auto" /><p className="text-sm text-center font-medium">{t('assistantHello')}</p><div className="grid grid-cols-2 gap-2">{quick.map(q => <Button key={q.key} variant="outline" className="h-auto min-h-12 justify-start whitespace-normal text-start text-xs gap-2" onClick={() => { setInput(t(q.key)); inputRef.current?.focus(); }}><q.icon className="h-4 w-4 shrink-0 text-primary" />{t(q.key)}</Button>)}</div></div>}
      {messages.map((m, i) => <div key={i} className={`mb-3 flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
        <div className={`max-w-[92%] min-w-0 rounded-lg p-3 text-sm break-words ${m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
          {m.spoken && <p className="mb-1 flex items-center gap-1 text-[11px] opacity-80"><Mic className="h-3 w-3" />{t('spokenRequest')}</p>}
          <div className="prose prose-sm dark:prose-invert max-w-none [&_a]:text-primary"><ReactMarkdown>{m.content}</ReactMarkdown></div>
          {m.proposal?.denied && <p className="mt-2 text-xs font-medium text-destructive">{t('deniedNote')}</p>}
          {m.proposal?.action === 'unavailable' && <p className="mt-2 text-xs font-medium text-muted-foreground">{t('unavailableNote')}</p>}
          {m.proposal?.stats && <div className="mt-3 space-y-2">
            <dl className="grid grid-cols-2 gap-2">{m.proposal.stats.map(s => <div key={s.key} className="rounded-md border bg-background p-2"><dt className="text-[11px] text-muted-foreground">{t(s.key)}</dt><dd className="text-base font-semibold">{s.value === null ? t('statUnavailable') : s.value.toLocaleString(language)}</dd></div>)}</dl>
            <Button asChild size="sm" variant="outline"><Link to="/admin" onClick={() => !fullPage && setOpen(false)}>{t('openAdmin')}</Link></Button>
          </div>}
          {m.proposal && m.state && <div className="mt-3 border-t border-border pt-2 space-y-2">
            <p className="text-xs font-medium">{t('reviewAction')}</p>
            {m.proposal.patch.length > 0 && <dl className="text-xs space-y-1">{m.proposal.patch.map(p => <div key={p.field}><dt className="font-semibold">{p.field}</dt><dd className="whitespace-pre-wrap">{p.value}</dd></div>)}</dl>}
            {m.proposal.draft && <p className="text-xs whitespace-pre-wrap">{m.proposal.draft}</p>}
            {m.state === 'pending' ? <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={executing} onClick={() => m.proposal && execute(m.proposal, i)}>{executing ? <Loader2 className="h-4 w-4 me-1 animate-spin" /> : <Check className="h-4 w-4 me-1" />}{t('confirm')}</Button>
              <Button size="sm" variant="ghost" disabled={executing} onClick={() => m.proposal && decline(m.proposal, i)}>{t('voiceCancel')}</Button>
            </div> : <p className="text-xs font-medium">{t(statusKey[m.state])}</p>}
          </div>}
          {m.role === 'assistant' && <Button size="sm" variant="ghost" className="mt-1 h-7 px-2 text-xs" onClick={() => voice.speak(m.content)}><Volume2 className="h-3.5 w-3.5 me-1" />{t('voiceListen')}</Button>}
        </div>
      </div>)}
      {loading && <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{t('assistantWorking')}</p>}
      {failedText && <div role="alert" className="space-y-2 text-sm text-destructive"><p>{t('assistantFailed')}</p><Button variant="outline" size="sm" onClick={() => send(failedText, { retry: true })}><RotateCcw className="h-4 w-4 me-1" />{t('retryAction')}</Button></div>}
      <div ref={endRef} />
    </ScrollArea>
    {notice && <p role="alert" className="flex items-start gap-2 border-t bg-muted/60 px-3 py-2 text-xs"><span className="flex-1">{notice}</span><button type="button" aria-label={t('assistantClose')} onClick={() => setNotice(null)}><X className="h-3.5 w-3.5" /></button></p>}
    {voice.speaking && <div role="status" className="flex items-center gap-2 border-t bg-cyan-500/10 px-3 py-2 text-xs">
      <Volume2 className={`h-4 w-4 text-cyan-600 ${voice.paused ? '' : 'motion-safe:animate-pulse'}`} /><span className="flex-1 min-w-0 truncate">{t('voiceSpeaking')}</span>
      {voice.paused
        ? <Button size="sm" variant="outline" className="h-7" onClick={voice.resumeSpeaking}><Play className="h-3.5 w-3.5 me-1" />{t('voiceResume')}</Button>
        : <Button size="sm" variant="outline" className="h-7" onClick={voice.pauseSpeaking}><Pause className="h-3.5 w-3.5 me-1" />{t('voicePause')}</Button>}
      <Button size="sm" variant="outline" className="h-7" onClick={voice.stopSpeaking}><Square className="h-3.5 w-3.5 me-1" />{t('voiceInterrupt')}</Button>
    </div>}
    {voice.phase === 'listening' ? <div role="status" className="flex flex-wrap items-center gap-2 border-t p-3">
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center" aria-hidden><span className="absolute inset-0 rounded-full bg-red-500/30" style={{ transform: `scale(${1 + voice.level})` }} /><Mic className="relative h-4 w-4 text-red-600" /></span>
      <span className="flex-1 min-w-0 text-sm">{t('voiceListening')}</span>
      <Button size="sm" onClick={voice.stop}><Send className="h-4 w-4 me-1" />{t('voiceStop')}</Button>
      <Button size="sm" variant="ghost" onClick={voice.cancel}>{t('voiceCancel')}</Button>
    </div> : <form className="flex items-center gap-2 p-3 border-t" onSubmit={e => { e.preventDefault(); void send(); }}>
      <Button type="button" size="icon" variant="outline" disabled={loading || voice.phase === 'transcribing'} aria-label={t('voiceStart')} title={t('voiceStart')} onClick={askMicrophone} className="shrink-0 border-cyan-400 text-cyan-700 dark:text-cyan-300">
        {voice.phase === 'transcribing' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mic className="h-4 w-4" />}
      </Button>
      <Input ref={inputRef} aria-label={t('assistantPlaceholder')} value={input} onChange={e => setInput(e.target.value)} placeholder={voice.phase === 'transcribing' ? t('voiceTranscribing') : t('assistantPlaceholder')} disabled={loading} className="min-w-0" />
      <Button type="submit" size="icon" disabled={loading || !input.trim()} aria-label={t('confirm')} className="shrink-0"><Send className="h-4 w-4" /></Button>
    </form>}
  </>;

  const historyView = <ScrollArea className="flex-1 min-h-0 p-3">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-semibold">{t('historyTitle')}</h3>
      {confirmClear
        ? <div className="flex flex-wrap items-center gap-2 text-xs"><span>{t('historyClearConfirm')}</span><Button size="sm" variant="destructive" onClick={clearHistory}>{t('confirm')}</Button><Button size="sm" variant="ghost" onClick={() => setConfirmClear(false)}>{t('voiceCancel')}</Button></div>
        : <Button size="sm" variant="outline" disabled={!history.data?.length && !messages.length} onClick={() => setConfirmClear(true)}><Trash2 className="h-4 w-4 me-1" />{t('historyClear')}</Button>}
    </div>
    {history.isLoading && <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{t('assistantWorking')}</p>}
    {history.isError && <div role="alert" className="space-y-2 text-sm text-destructive"><p>{t('historyError')}</p><Button variant="outline" size="sm" onClick={() => history.refetch()}><RotateCcw className="h-4 w-4 me-1" />{t('retryAction')}</Button></div>}
    {history.data && history.data.length === 0 && <p className="text-sm text-muted-foreground">{t('historyEmpty')}</p>}
    <ul className="space-y-2">{history.data?.map(row => <li key={row.id} className="rounded-md border p-2 text-xs">
      <div className="flex items-center justify-between gap-2"><span className="font-semibold">{t(`act_${row.action}`)}</span><span className={row.status === 'done' ? 'text-emerald-600' : row.status === 'cancelled' ? 'text-muted-foreground' : 'text-destructive'}>{t(statusKey[row.status as LogStatus] ?? 'statusFailed')}</span></div>
      {row.detail && <p className="mt-1 break-words text-muted-foreground">{row.detail}</p>}
      <div className="mt-1 flex items-center justify-between gap-2"><time className="text-muted-foreground" dateTime={row.created_at}>{new Date(row.created_at).toLocaleString(language)}</time>
        {row.result_path && row.status === 'done' && <Link className="font-medium text-primary underline" to={row.result_path} onClick={() => !fullPage && setOpen(false)}>{t('viewResult')}</Link>}</div>
    </li>)}</ul>
  </ScrollArea>;

  const content = <div className={`relative flex flex-col ${fullPage ? 'h-[min(760px,calc(100dvh-9rem))] min-h-[400px]' : 'h-[min(620px,calc(100dvh-8rem))]'}`}>
    <header className="flex items-center gap-2 p-3 border-b bg-gradient-to-r from-slate-950 via-indigo-950 to-cyan-950 text-white">
      <span className="relative shrink-0"><span className="absolute -inset-1 rounded-full bg-gradient-to-tr from-cyan-400 via-fuchsia-500 to-indigo-500 opacity-80 blur-sm motion-safe:animate-pulse" aria-hidden /><img src={avatar.url} alt="" className="relative h-12 w-12 rounded-full object-cover ring-2 ring-cyan-300/70" /></span>
      <div className="min-w-0 flex-1"><h2 className="text-sm font-semibold truncate">YAT AI Assistant</h2><p className="text-xs text-cyan-100/80 truncate">{t('assistantSubtitle')}</p></div>
      <Button size="icon" variant="ghost" className={headerButton} aria-pressed={muted} aria-label={muted ? t('voiceOn') : t('voiceOff')} title={muted ? t('voiceOn') : t('voiceOff')} onClick={toggleMuted}>{muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}</Button>
      {view === 'chat'
        ? <Button size="icon" variant="ghost" className={headerButton} aria-label={t('historyTitle')} title={t('historyTitle')} onClick={() => setView('history')}><History className="h-4 w-4" /></Button>
        : <Button size="icon" variant="ghost" className={headerButton} aria-label={t('backToChat')} title={t('backToChat')} onClick={() => { setView('chat'); setConfirmClear(false); }}><ArrowLeft className="h-4 w-4 rtl:rotate-180" /></Button>}
      {!fullPage && <Button size="icon" variant="ghost" className={headerButton} aria-label={t('assistantClose')} onClick={() => setOpen(false)}><X className="h-4 w-4" /></Button>}
    </header>
    {view === 'chat' ? chat : historyView}
    {consentOpen && <div role="dialog" aria-modal="true" aria-labelledby="voice-consent-title" className="absolute inset-0 z-10 flex items-center justify-center bg-background/90 p-4">
      <div className="max-w-sm space-y-3 rounded-lg border bg-card p-4 shadow-lg">
        <h3 id="voice-consent-title" className="flex items-center gap-2 text-sm font-semibold"><Mic className="h-4 w-4 text-cyan-600" />{t('voiceConsentTitle')}</h3>
        <p className="text-xs text-muted-foreground">{t('voiceConsentBody')}</p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button size="sm" variant="ghost" onClick={() => setConsentOpen(false)}>{t('voiceCancel')}</Button>
          <Button size="sm" onClick={() => { localStorage.setItem(CONSENT_KEY, '1'); setConsentOpen(false); void voice.start(); }}>{t('voiceConsentAccept')}</Button>
        </div>
      </div>
    </div>}
  </div>;
  return <>
    {fullPage ? content : <>
      {!open && <Button variant="outline" size="icon" aria-label={t('assistantOpen')} title={t('assistantOpen')} onClick={() => setOpen(true)} className="fixed bottom-20 md:bottom-6 end-20 z-50 h-14 w-14 rounded-full p-0 overflow-hidden border-2 border-cyan-300 shadow-[0_0_18px_4px_rgba(34,211,238,0.55)] motion-safe:hover:scale-105"><img src={avatar.url} alt="" className="h-full w-full object-cover" /></Button>}
      {!open && voice.speaking && location.pathname !== '/assistant' && <Button size="sm" onClick={voice.stopSpeaking} className="fixed bottom-36 md:bottom-24 end-4 z-50 shadow-lg"><Square className="h-3.5 w-3.5 me-1" />{t('voiceInterrupt')}</Button>}
      {open && <aside aria-label="YAT AI Assistant" className="fixed bottom-20 end-4 z-[60] w-[380px] max-w-[calc(100vw-2rem)] bg-card border border-cyan-400/40 rounded-lg shadow-[0_0_30px_rgba(99,102,241,0.35)] overflow-hidden">{content}</aside>}
    </>}
    {postDraft !== null && <PostCreationDialog open onOpenChange={value => !value && setPostDraft(null)} initialContent={postDraft} onPostCreated={() => setPostDraft(null)} />}
  </>;
};
