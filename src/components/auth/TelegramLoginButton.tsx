import React, { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import DataState from '@/components/DataState';

declare global { interface Window { onTelegramAuth?: (user: any) => void } }

const TelegramLoginButton: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [botUsername, setBotUsername] = useState<string | null>(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const { toast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const loadConfiguration = async () => {
      setConfigLoading(true);
      setConfigError(null);
      setBotUsername(null);
      try {
        const { data, error } = await supabase.functions.invoke('telegram-auth', { method: 'GET' });
        if (error) throw error;
        if (!data?.bot_username) throw new Error('not configured');
        const clean = String(data.bot_username).replace(/^https?:\/\//i, '').replace(/^t\.me\//i, '').replace(/^@/, '').trim();
        if (!clean) throw new Error('not configured');
        if (active) setBotUsername(clean);
      } catch (error) {
        if (!active) return;
        console.error('telegram-auth config error', error);
        setConfigError(t('auth.telegramUnavailable'));
      } finally {
        if (active) setConfigLoading(false);
      }
    };
    void loadConfiguration();
    return () => { active = false; };
  }, [revision, t]);

  useEffect(() => {
    const friendly = (raw: string): string => {
      const message = (raw || '').toLowerCase();
      if (message.includes('bad telegram signature') || message.includes('signature')) return t('auth.telegramInvalidSignature');
      if (message.includes('outdated') || message.includes('auth_date') || message.includes('expired')) return t('auth.telegramExpired');
      if (message.includes('invalid payload') || message.includes('invalid')) return t('auth.telegramInvalidData');
      if (message.includes('not configured')) return t('auth.telegramNotConfigured');
      if (message.includes('failed to generate token')) return t('auth.telegramSessionFailed');
      if (message.includes('network') || message.includes('fetch')) return t('auth.telegramNetwork');
      return t('auth.telegramFailed');
    };

    window.onTelegramAuth = async (telegramUser: any) => {
      try {
        const { data, error } = await supabase.functions.invoke('telegram-auth', { body: telegramUser });
        let serverMessage: string | undefined = data?.error;
        if (error && (error as any).context?.json) {
          try { serverMessage = (await (error as any).context.json())?.error; } catch { /* use translated fallback */ }
        } else if (error && (error as any).context?.text) {
          try { serverMessage = await (error as any).context.text(); } catch { /* use translated fallback */ }
        }
        if (error || serverMessage || !data?.token_hash) throw new Error(serverMessage || error?.message || 'Telegram auth failed');
        const { error: otpError } = await supabase.auth.verifyOtp({ type: 'magiclink', token_hash: data.token_hash });
        if (otpError) throw otpError;
        toast({ title: t('auth.welcomeBack'), description: t('auth.loginSuccess') });
        navigate('/profile');
      } catch (error) {
        console.error('Telegram auth error:', error);
        toast({ title: t('auth.telegramFailed'), description: friendly(error instanceof Error ? error.message : String(error)), variant: 'destructive' });
      }
    };
    return () => { delete window.onTelegramAuth; };
  }, [navigate, t, toast]);

  useEffect(() => {
    if (!botUsername || !containerRef.current) return;
    containerRef.current.innerHTML = '';
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://telegram.org/js/telegram-widget.js?22';
    script.setAttribute('data-telegram-login', botUsername);
    script.setAttribute('data-size', 'large');
    script.setAttribute('data-radius', '8');
    script.setAttribute('data-onauth', 'onTelegramAuth(user)');
    script.setAttribute('data-request-access', 'write');
    script.setAttribute('data-userpic', 'false');
    script.onerror = () => setConfigError(t('auth.telegramUnavailable'));
    containerRef.current.appendChild(script);
  }, [botUsername, t]);

  if (configLoading) return <DataState loading className="border py-2 text-xs" />;
  if (configError) return <DataState error={configError} errorTitle={t('auth.telegramFailed')} errorDescription={configError} onRetry={() => setRevision((value) => value + 1)} className="py-3 text-xs" />;
  return <div ref={containerRef} className="flex w-full justify-center [&>iframe]:!w-full" />;
};

export default TelegramLoginButton;
