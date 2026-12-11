-- 1. Contact columns private
REVOKE SELECT ON public.profiles FROM anon, authenticated;
GRANT SELECT (id, user_type, name, avatar_url, bio, location, website, created_at, updated_at, birthday, country, city, sport_type, category_id, cover_photo_url, platform_rating, rating_count, latitude, longitude, professional_title, languages, talent_level, availability, about_me) ON public.profiles TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_profiles_contact(_ids uuid[])
RETURNS TABLE(id uuid, email text, phone text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.email, p.phone FROM public.profiles p
  WHERE p.id = ANY(_ids) AND auth.uid() IS NOT NULL AND (
    p.id = auth.uid()
    OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator')
    OR p.user_type IN ('organization','agent')
    OR EXISTS (SELECT 1 FROM public.talent_resumes r WHERE r.user_id = p.id AND r.is_public)
    OR EXISTS (SELECT 1 FROM public.connections c WHERE c.status = 'accepted'
       AND ((c.user_id = auth.uid() AND c.connected_user_id = p.id) OR (c.connected_user_id = auth.uid() AND c.user_id = p.id)))
  ) $$;
REVOKE EXECUTE ON FUNCTION public.get_profiles_contact(uuid[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_profiles_contact(uuid[]) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.find_profile_by_email(_email text)
RETURNS TABLE(id uuid, name text, avatar_url text, user_type text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.name, p.avatar_url, p.user_type FROM public.profiles p
  WHERE auth.uid() IS NOT NULL AND lower(p.email) = lower(trim(_email)) AND p.id <> auth.uid() LIMIT 1 $$;
REVOKE EXECUTE ON FUNCTION public.find_profile_by_email(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.find_profile_by_email(text) TO authenticated, service_role;

-- 2. Audit log
CREATE TABLE public.admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  actor_role text,
  action text NOT NULL,
  target_table text NOT NULL,
  target_id text,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_audit_log_created_idx ON public.admin_audit_log (created_at DESC);
CREATE INDEX admin_audit_log_actor_idx ON public.admin_audit_log (actor_id, created_at DESC);
ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins see all, moderators their own" ON public.admin_audit_log FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')) OR actor_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.log_staff_action()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _role text;
  _row jsonb := to_jsonb(COALESCE(NEW, OLD));
  _owner_col text := TG_ARGV[0];
  _always boolean := COALESCE(TG_ARGV[1], 'false')::boolean;
  _details jsonb;
BEGIN
  IF _uid IS NULL THEN RETURN NULL; END IF;
  _role := CASE WHEN public.has_role(_uid,'admin') THEN 'admin' WHEN public.has_role(_uid,'moderator') THEN 'moderator' ELSE NULL END;
  IF NOT _always THEN
    IF _role IS NULL THEN RETURN NULL; END IF;
    IF _owner_col IS NOT NULL AND _owner_col <> '' AND (_row->>_owner_col) = _uid::text THEN RETURN NULL; END IF;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    SELECT jsonb_object_agg(n.key, jsonb_build_object('from', to_jsonb(OLD)->n.key, 'to', n.value)) INTO _details
    FROM jsonb_each(to_jsonb(NEW)) n
    WHERE n.key NOT IN ('updated_at','email','phone') AND n.value IS DISTINCT FROM to_jsonb(OLD)->n.key;
    IF _details IS NULL THEN RETURN NULL; END IF;
  ELSE
    _details := _row - 'email' - 'phone';
  END IF;
  INSERT INTO public.admin_audit_log(actor_id, actor_role, action, target_table, target_id, details)
  VALUES (_uid, COALESCE(_role,'user'), lower(TG_OP), TG_TABLE_NAME, _row->>'id', _details);
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.log_staff_action() FROM public, anon, authenticated;

CREATE TRIGGER audit_user_roles AFTER INSERT OR UPDATE OR DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.log_staff_action('', 'true');
CREATE TRIGGER audit_moderation_reports AFTER UPDATE OR DELETE ON public.moderation_reports FOR EACH ROW EXECUTE FUNCTION public.log_staff_action('reporter_user_id');
CREATE TRIGGER audit_verification_requests AFTER UPDATE OR DELETE ON public.verification_requests FOR EACH ROW EXECUTE FUNCTION public.log_staff_action('user_id');
CREATE TRIGGER audit_profiles AFTER UPDATE OR DELETE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.log_staff_action('id');
CREATE TRIGGER audit_posts AFTER UPDATE OR DELETE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.log_staff_action('user_id');
CREATE TRIGGER audit_comments AFTER UPDATE OR DELETE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.log_staff_action('user_id');
CREATE TRIGGER audit_events AFTER UPDATE OR DELETE ON public.events FOR EACH ROW EXECUTE FUNCTION public.log_staff_action('organizer_id');
CREATE TRIGGER audit_communities AFTER UPDATE OR DELETE ON public.communities FOR EACH ROW EXECUTE FUNCTION public.log_staff_action('creator_id');
CREATE TRIGGER audit_marketplace AFTER UPDATE OR DELETE ON public.marketplace_listings FOR EACH ROW EXECUTE FUNCTION public.log_staff_action('user_id');
CREATE TRIGGER audit_ads AFTER INSERT OR UPDATE OR DELETE ON public.advertisements FOR EACH ROW EXECUTE FUNCTION public.log_staff_action('');

-- 3. Role separation: moderators handle content moderation
ALTER POLICY "Admins can view all moderation reports" ON public.moderation_reports
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'moderator'));
ALTER POLICY "Admins can update moderation reports" ON public.moderation_reports
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'moderator'));
ALTER POLICY "Admins can update any post" ON public.posts
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'moderator'));
ALTER POLICY "Admins can delete any post" ON public.posts
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'moderator'));
ALTER POLICY "Users can delete own comments" ON public.comments
  USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'moderator'));

-- Only admins manage roles, signed in only; nobody removes the last admin
ALTER POLICY "Admins can manage all roles" ON public.user_roles TO authenticated;
ALTER POLICY "Users can view their own roles" ON public.user_roles TO authenticated;
CREATE OR REPLACE FUNCTION public.guard_last_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.role = 'admin' AND (TG_OP = 'DELETE' OR NEW.role <> 'admin')
     AND (SELECT count(*) FROM public.user_roles WHERE role = 'admin') <= 1 THEN
    RAISE EXCEPTION 'Cannot remove the last administrator';
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_last_admin() FROM public, anon, authenticated;
CREATE TRIGGER guard_last_admin BEFORE UPDATE OR DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.guard_last_admin();

-- 4. Internal trigger functions not callable via API
REVOKE EXECUTE ON FUNCTION public.award_comment_xp(), public.award_connection_xp(), public.award_like_xp(), public.award_post_xp(),
  public.create_talent_presence(), public.enforce_account_links_limit(), public.enforce_user_category_limit(), public.handle_first_admin(),
  public.handle_new_user(), public.handle_updated_at(), public.handle_verification_approved(), public.init_user_levels(),
  public.trg_community_member_change(), public.trg_community_post(), public.trg_guard_member_role(), public.trg_notify_comment(),
  public.trg_notify_connection(), public.trg_notify_course_enrollment(), public.trg_notify_event_attendee(), public.trg_notify_event_change(),
  public.trg_notify_job_application(), public.trg_notify_post_like(), public.trg_notify_request_application(), public.update_music_likes_count(),
  public.update_music_plays_count(), public.update_page_comments_count(), public.update_page_likes_count(), public.update_post_comments_count(),
  public.update_post_likes_count(), public.update_post_shares_count(), public.update_talent_rating()
  FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.create_conversation_with_participant(uuid), public.create_group_conversation(text, uuid[]), public.sync_linked_account(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_conversation_with_participant(uuid), public.create_group_conversation(text, uuid[]), public.sync_linked_account(uuid) TO authenticated;