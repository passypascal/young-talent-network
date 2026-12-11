
- Notifications are created only by SECURITY DEFINER DB triggers (push_notification); the client reads them via src/hooks/useNotifications.ts. Why: users must never insert notifications for others.
- New cross-service UI strings go in src/i18n/connected.ts (en, fr, ru, es, ar, pt). Why: the global dictionary only has en/fr/ru.
