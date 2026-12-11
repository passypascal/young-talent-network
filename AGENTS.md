
- Notifications are created only by SECURITY DEFINER DB triggers (push_notification); the client reads them via src/hooks/useNotifications.ts. Why: users must never insert notifications for others.
- New cross-service UI strings go in src/i18n/connected.ts (en, fr, ru, es, ar, pt). Why: the global dictionary only has en/fr/ru.
- Post author joins must use profiles!posts_user_id_fkey: posts has a second profiles FK (linked_profile_id), so bare profiles(...) is ambiguous.
- Community permissions come from DB function community_role() (creator=admin, moderators via community_members.role); UI only mirrors it.
