
- Notifications are created only by SECURITY DEFINER DB triggers (push_notification); the client reads them via src/hooks/useNotifications.ts. Why: users must never insert notifications for others.
- New cross-service UI strings go in src/i18n/connected.ts (en, fr, ru, es, ar, pt). Why: the global dictionary only has en/fr/ru.
- Post author joins must use profiles!posts_user_id_fkey: posts has a second profiles FK (linked_profile_id), so bare profiles(...) is ambiguous.
- Community permissions come from DB function community_role() (creator=admin, moderators via community_members.role); UI only mirrors it.
- Discover relevance + reasons live in src/lib/discoverRanking.ts (tested); keep scoring there, not in components.
- Vitest is pinned to v2 because the project uses Vite 5.
- profiles.email/phone are column-revoked for clients: never select('*') on profiles; use PUBLIC_PROFILE_COLUMNS and getProfileContacts() from src/lib/profileContact.ts (server decides visibility). A new profiles column needs an explicit GRANT SELECT. Why: protect personal contact data.
- Staff actions are logged by the log_staff_action() trigger into admin_audit_log (no client writes). Moderators: reports, posts, comments; everything else admin-only, enforced in RLS. Why: role separation + traceability.
- Super admin = app_role 'super_admin' checked by is_super_admin(); a "Super admin full access" policy exists on every public table (audit log read-only) and storage.objects. A new table needs the same policy. Why: owner requires one account able to edit/create everything.
