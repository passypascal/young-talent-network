import React, { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import DataState from '@/components/DataState';

declare global { interface Window { VKIDSDK?: any } }
const VK_APP_ID = 54599927;
const SDK_SRC = 'https://unpkg.com/@vkid/sdk@<3.0.0/dist-sdk/umd/index.js';

const loadSdk = () => new Promise<void>((resolve, reject) => {
  if (window.VKIDSDK) return resolve();
  const existing = document.querySelector(`script[src="${SDK_SRC}"]`) as HTMLScriptElement | null;
  if (existing) {
    existing.addEventListener('load', () => resolve());
    existing.addEventListener('error', () => { existing.remove(); reject(new Error('VKID SDK failed to load')); });
    return;
  }
  const script = document.createElement('script');
  script.src = SDK_SRC;
  script.async = true;
  script.onload = () => resolve();
  script.onerror = () => { script.remove(); reject(new Error('VKID SDK failed to load')); };
  document.head.appendChild(script);
});

const VKLoginButton: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const renderedRef = useRef(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const { toast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    (async () => {
      try {
        await loadSdk();
        if (cancelled || !containerRef.current || renderedRef.current) return;
        const VKID = window.VKIDSDK;
        VKID.Config.init({ app: VK_APP_ID, redirectUrl: window.location.origin, responseMode: VKID.ConfigResponseMode.Callback, source: VKID.ConfigSource.LOWCODE, scope: 'email' });
        const oauth = new VKID.OAuthList();
        oauth.render({ container: containerRef.current, oauthList: ['vkid', 'mail_ru'] })
          .on(VKID.WidgetEvents.ERROR, (error: any) => {
            console.error('VKID error', error);
            toast({ title: t('auth.vkError'), description: t('auth.vkFailed'), variant: 'destructive' });
          })
          .on(VKID.OAuthListInternalEvents.LOGIN_SUCCESS, async (payload: any) => {
            try {
              const tokens = await VKID.Auth.exchangeCode(payload.code, payload.device_id);
              const { data, error } = await supabase.functions.invoke('vk-auth', { body: { access_token: tokens.access_token, user_id: tokens.user_id } });
              if (error || !data?.token_hash) throw new Error(error?.message || data?.error || 'VK auth failed');
              const { error: otpError } = await supabase.auth.verifyOtp({ type: 'magiclink', token_hash: data.token_hash });
              if (otpError) throw otpError;
              toast({ title: t('auth.welcomeBack'), description: t('auth.loginSuccess') });
              navigate('/profile');
            } catch (error) {
              console.error(error);
              toast({ title: t('auth.vkError'), description: t('auth.vkFailed'), variant: 'destructive' });
            }
          });
        renderedRef.current = true;
      } catch (error) {
        console.error(error);
        if (!cancelled) setLoadError(t('auth.vkFailed'));
      }
    })();
    return () => { cancelled = true; };
  }, [navigate, revision, t, toast]);

  if (loadError) return <DataState error={loadError} errorTitle={t('auth.vkError')} errorDescription={loadError} onRetry={() => setRevision((value) => value + 1)} className="py-3 text-xs" />;
  return <div ref={containerRef} className="w-full [&_iframe]:!w-full" />;
};

export default VKLoginButton;
