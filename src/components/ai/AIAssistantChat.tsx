import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Send, X, Loader2, Search, UserRound, Navigation, FilePlus, ShoppingBag, Calendar, RotateCcw, Check, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PostCreationDialog } from '@/components/PostCreationDialog';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/i18n/LanguageContext';
import { useConnectedT } from '@/i18n/connected';
import { toast } from 'sonner';
import { allowedCompanionPaths, companionProposalSchema, validateProfileProposal } from '../../../supabase/functions/_shared/companionActions';
import avatar from '@/assets/yat-assistant.asset.json';
import type { CompanionProposal } from '../../../supabase/functions/_shared/companionActions';
type Proposal = CompanionProposal;
type Message = { role: 'user' | 'assistant'; content: string; proposal?: Proposal; done?: boolean };
export const AIAssistantChat = ({ fullPage = false }: { fullPage?: boolean }) => {
  const [open, setOpen] = useState(false); const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState(''); const [loading, setLoading] = useState(false);
  const [executing, setExecuting] = useState(false); const [failedText, setFailedText] = useState<string | null>(null);
  const [postDraft, setPostDraft] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null); const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate(); const location = useLocation(); const qc = useQueryClient();
  const { language } = useLanguage(); const t = useConnectedT();
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [messages, loading]);
  const send = async (text = input, retry = false) => {
    if (!text.trim() || loading) return;
    const next = retry ? messages : [...messages, { role: 'user' as const, content: text.trim() }];
    setMessages(next); setInput(''); setLoading(true); setFailedText(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate('/auth'); throw new Error(t('assistantFailed')); }
      const { data, error } = await supabase.functions.invoke('assistant-companion', { body: {
        messages: next.slice(-20).map(({ role, content }) => ({ role, content })), language, page: location.pathname,
      } });
      if (error) throw error;
      const proposal = companionProposalSchema.parse(data);
      setMessages([...next, { role: 'assistant', content: proposal.reply, proposal }]);
    } catch {
      setFailedText(text); setInput(text); toast.error(t('assistantFailed'));
    } finally { setLoading(false); inputRef.current?.focus(); }
  };
  const execute = async (proposal: Proposal, index: number) => {
    if (executing) return;
    setExecuting(true);
    try {
      if (proposal.action === 'update_profile') {
        const patch = validateProfileProposal(proposal.patch);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Sign in required');
        const { data, error } = await supabase.from('profiles').update(patch).eq('id', user.id).select('id').single();
        if (error || !data) throw error || new Error('Update failed');
        await qc.invalidateQueries(); toast.success(t('profileUpdated'));
      } else if (proposal.action === 'navigate') {
        if (!allowedCompanionPaths.includes(proposal.path)) throw new Error('Invalid page');
        navigate(proposal.path); if (!fullPage) setOpen(false);
      } else if (proposal.action === 'search') { navigate(`/discover?q=${encodeURIComponent(proposal.query)}`); if (!fullPage) setOpen(false); }
      else if (proposal.action === 'compose_post') { setPostDraft(proposal.draft); }
      else if (proposal.action === 'compose_product' || proposal.action === 'compose_event') {
        const kind = proposal.action === 'compose_product' ? 'product' : 'event';
        sessionStorage.setItem(`yat-companion-${kind}`, proposal.draft);
        navigate(kind === 'product' ? '/marketplace?compose=1' : '/events?compose=1');
        if (!fullPage) setOpen(false);
      }
      setMessages(prev => prev.map((m, i) => i === index ? { ...m, done: true } : m));
    } catch { toast.error(t('assistantFailed')); } finally { setExecuting(false); }
  };
  const quick = [{ key: 'navigateAction', icon: Navigation }, { key: 'profileAction', icon: UserRound }, { key: 'searchAction', icon: Search }, { key: 'postAction', icon: FilePlus }, { key: 'productAction', icon: ShoppingBag }, { key: 'eventAction', icon: Calendar }];
  const content = <div className={`flex flex-col ${fullPage ? 'h-[min(760px,calc(100dvh-9rem))] min-h-[400px]' : 'h-[min(620px,calc(100dvh-8rem))]'}`}>
    <header className="flex items-center gap-3 p-3 border-b bg-gradient-to-r from-slate-950 via-indigo-950 to-cyan-950 text-white">
      <span className="relative shrink-0"><span className="absolute -inset-1 rounded-full bg-gradient-to-tr from-cyan-400 via-fuchsia-500 to-indigo-500 opacity-80 blur-sm motion-safe:animate-pulse" aria-hidden /><img src={avatar.url} alt="" className="relative h-12 w-12 rounded-full object-cover ring-2 ring-cyan-300/70" /></span>
      <div className="min-w-0 flex-1"><h2 className="text-sm font-semibold">YAT AI Assistant</h2><p className="text-xs text-cyan-100/80">{t('assistantSubtitle')}</p></div>
      {!fullPage && <Button size="icon" variant="ghost" className="text-white hover:bg-white/10 hover:text-white" aria-label={t('assistantClose')} onClick={() => setOpen(false)}><X className="h-4 w-4" /></Button>}
    </header>
    <ScrollArea className="flex-1 min-h-0 p-3">
      {messages.length === 0 && <div className="space-y-4 pb-3"><img src={avatar.url} alt="YAT AI" className="h-24 w-24 object-cover rounded-full mx-auto" /><p className="text-sm text-center font-medium">{t('assistantHello')}</p><div className="grid grid-cols-2 gap-2">{quick.map(q => <Button key={q.key} variant="outline" className="h-auto min-h-12 justify-start whitespace-normal text-start text-xs gap-2" onClick={() => { setInput(t(q.key)); inputRef.current?.focus(); }}><q.icon className="h-4 w-4 shrink-0 text-primary" />{t(q.key)}</Button>)}</div></div>}
      {messages.map((m, i) => <div key={i} className={`mb-3 flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
        <div className={`max-w-[92%] min-w-0 rounded-lg p-3 text-sm break-words ${m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
          <div className="prose prose-sm dark:prose-invert max-w-none [&_a]:text-primary"><ReactMarkdown>{m.content}</ReactMarkdown></div>
          {m.proposal && m.proposal.action !== 'none' && <div className="mt-3 border-t border-border pt-2 space-y-2">
            <p className="text-xs font-medium">{t('reviewAction')}</p>
            {m.proposal.patch.length > 0 && <dl className="text-xs space-y-1">{m.proposal.patch.map(p => <div key={p.field}><dt className="font-semibold">{p.field}</dt><dd className="whitespace-pre-wrap">{p.value}</dd></div>)}</dl>}
            {m.proposal.draft && <p className="text-xs whitespace-pre-wrap">{m.proposal.draft}</p>}
            <Button size="sm" disabled={executing || m.done} onClick={() => m.proposal && execute(m.proposal, i)}>
              {executing ? <Loader2 className="h-4 w-4 me-1 animate-spin" /> : <Check className="h-4 w-4 me-1" />}{m.done ? t('upToDate') : t('confirm')}
            </Button>
          </div>}
        </div>
      </div>)}
      {loading && <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{t('assistantWorking')}</p>}
      {failedText && <div role="alert" className="space-y-2 text-sm text-destructive"><p>{t('assistantFailed')}</p><Button variant="outline" size="sm" onClick={() => send(failedText, true)}><RotateCcw className="h-4 w-4 me-1" />{t('retryAction')}</Button></div>}
      <div ref={endRef} />
    </ScrollArea>
    <form className="flex items-center gap-2 p-3 border-t" onSubmit={e => { e.preventDefault(); send(); }}>
      <Input ref={inputRef} aria-label={t('assistantPlaceholder')} value={input} onChange={e => setInput(e.target.value)} placeholder={t('assistantPlaceholder')} disabled={loading} className="min-w-0" />
      <Button type="submit" size="icon" disabled={loading || !input.trim()} aria-label={t('confirm')} className="shrink-0"><Send className="h-4 w-4" /></Button>
    </form>
  </div>;
  return <>
    {fullPage ? content : <>
      {!open && <Button variant="outline" size="icon" aria-label={t('assistantOpen')} title={t('assistantOpen')} onClick={() => setOpen(true)} className="fixed bottom-20 md:bottom-6 end-20 z-50 h-14 w-14 rounded-full p-0 overflow-hidden border-2 border-cyan-300 shadow-[0_0_18px_4px_rgba(34,211,238,0.55)] motion-safe:hover:scale-105"><img src={avatar.url} alt="" className="h-full w-full object-cover" /></Button>}
      {open && <aside aria-label="YAT AI Assistant" className="fixed bottom-20 end-4 z-[60] w-[380px] max-w-[calc(100vw-2rem)] bg-card border border-cyan-400/40 rounded-lg shadow-[0_0_30px_rgba(99,102,241,0.35)] overflow-hidden">{content}</aside>}
    </>}
    {postDraft !== null && <PostCreationDialog open onOpenChange={value => !value && setPostDraft(null)} initialContent={postDraft} onPostCreated={() => setPostDraft(null)} />}
  </>;
};
