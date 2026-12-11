CREATE OR REPLACE FUNCTION public.push_notification(_user uuid, _actor uuid, _type text, _title text, _message text, _link text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _user IS NULL OR _user = _actor THEN RETURN; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _user) THEN RETURN; END IF;
  INSERT INTO public.notifications(user_id, type, title, message, link) VALUES (_user, _type, _title, _message, _link);
END $$;
REVOKE EXECUTE ON FUNCTION public.push_notification(uuid,uuid,text,text,text,text) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.actor_name(_id uuid) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT name FROM public.profiles WHERE id = _id), 'Un membre YAT') $$;
REVOKE EXECUTE ON FUNCTION public.actor_name(uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.trg_notify_connection() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.push_notification(NEW.connected_user_id, NEW.user_id, 'connection', 'Nouvelle demande de connexion', public.actor_name(NEW.user_id) || ' souhaite se connecter avec vous', '/friends');
  ELSIF NEW.status = 'accepted' AND COALESCE(OLD.status,'') <> 'accepted' THEN
    PERFORM public.push_notification(NEW.user_id, NEW.connected_user_id, 'connection', 'Connexion acceptée', public.actor_name(NEW.connected_user_id) || ' a accepté votre demande', '/talent/' || NEW.connected_user_id);
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS notify_connection ON public.connections;
CREATE TRIGGER notify_connection AFTER INSERT OR UPDATE OF status ON public.connections FOR EACH ROW EXECUTE FUNCTION public.trg_notify_connection();

CREATE OR REPLACE FUNCTION public.trg_community_member_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c record; cid uuid;
BEGIN
  cid := COALESCE(NEW.community_id, OLD.community_id);
  UPDATE public.communities SET members_count = (SELECT count(*) FROM public.community_members WHERE community_id = cid) WHERE id = cid;
  IF TG_OP = 'INSERT' THEN
    SELECT creator_id, name INTO c FROM public.communities WHERE id = NEW.community_id;
    PERFORM public.push_notification(c.creator_id, NEW.user_id, 'community', 'Nouveau membre', public.actor_name(NEW.user_id) || ' a rejoint « ' || c.name || ' »', '/communities?tab=mine');
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS community_member_change ON public.community_members;
CREATE TRIGGER community_member_change AFTER INSERT OR DELETE ON public.community_members FOR EACH ROW EXECUTE FUNCTION public.trg_community_member_change();

CREATE OR REPLACE FUNCTION public.trg_notify_event_attendee() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e record;
BEGIN
  SELECT organizer_id, title INTO e FROM public.events WHERE id = NEW.event_id;
  PERFORM public.push_notification(e.organizer_id, NEW.user_id, 'event', 'Nouvelle inscription', public.actor_name(NEW.user_id) || ' participe à « ' || e.title || ' »', '/events');
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS notify_event_attendee ON public.event_attendees;
CREATE TRIGGER notify_event_attendee AFTER INSERT ON public.event_attendees FOR EACH ROW EXECUTE FUNCTION public.trg_notify_event_attendee();

CREATE OR REPLACE FUNCTION public.trg_notify_course_enrollment() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c record;
BEGIN
  SELECT instructor_id, title INTO c FROM public.courses WHERE id = NEW.course_id;
  PERFORM public.push_notification(c.instructor_id, NEW.student_id, 'course', 'Nouvel inscrit', public.actor_name(NEW.student_id) || ' suit « ' || c.title || ' »', '/learning');
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS notify_course_enrollment ON public.course_enrollments;
CREATE TRIGGER notify_course_enrollment AFTER INSERT ON public.course_enrollments FOR EACH ROW EXECUTE FUNCTION public.trg_notify_course_enrollment();

CREATE OR REPLACE FUNCTION public.trg_notify_job_application() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE j record;
BEGIN
  SELECT organization_id, title INTO j FROM public.job_postings WHERE id = NEW.job_id;
  PERFORM public.push_notification(j.organization_id, NEW.applicant_id, 'opportunity', 'Nouvelle candidature', public.actor_name(NEW.applicant_id) || ' a postulé à « ' || j.title || ' »', '/work');
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS notify_job_application ON public.job_applications;
CREATE TRIGGER notify_job_application AFTER INSERT ON public.job_applications FOR EACH ROW EXECUTE FUNCTION public.trg_notify_job_application();

CREATE OR REPLACE FUNCTION public.trg_notify_request_application() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record;
BEGIN
  SELECT user_id, title INTO r FROM public.talent_requests WHERE id = NEW.request_id;
  PERFORM public.push_notification(r.user_id, NEW.applicant_id, 'opportunity', 'Nouvelle candidature', public.actor_name(NEW.applicant_id) || ' a répondu à « ' || r.title || ' »', '/talent-marketplace');
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS notify_request_application ON public.talent_request_applications;
CREATE TRIGGER notify_request_application AFTER INSERT ON public.talent_request_applications FOR EACH ROW EXECUTE FUNCTION public.trg_notify_request_application();

CREATE OR REPLACE FUNCTION public.trg_notify_post_like() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.push_notification((SELECT user_id FROM public.posts WHERE id = NEW.post_id), NEW.user_id, 'like', 'Nouveau j''aime', public.actor_name(NEW.user_id) || ' aime votre publication', '/feed');
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS notify_post_like ON public.post_likes;
CREATE TRIGGER notify_post_like AFTER INSERT ON public.post_likes FOR EACH ROW EXECUTE FUNCTION public.trg_notify_post_like();

CREATE OR REPLACE FUNCTION public.trg_notify_comment() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.push_notification((SELECT user_id FROM public.posts WHERE id = NEW.post_id), NEW.user_id, 'comment', 'Nouveau commentaire', public.actor_name(NEW.user_id) || ' a commenté votre publication', '/feed');
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS notify_comment ON public.comments;
CREATE TRIGGER notify_comment AFTER INSERT ON public.comments FOR EACH ROW EXECUTE FUNCTION public.trg_notify_comment();

DROP POLICY IF EXISTS "Users can delete their notifications" ON public.notifications;
CREATE POLICY "Users can delete their notifications" ON public.notifications FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.user_community_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT community_id FROM public.community_members WHERE user_id = auth.uid() $$;
REVOKE EXECUTE ON FUNCTION public.user_community_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.user_community_ids() TO authenticated, service_role;

DROP POLICY IF EXISTS "Members viewable by community members" ON public.community_members;
CREATE POLICY "Members viewable by community members" ON public.community_members FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR community_id IN (select public.user_community_ids()));
DROP POLICY IF EXISTS "Users can leave communities" ON public.community_members;
CREATE POLICY "Users can leave communities" ON public.community_members FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX IF NOT EXISTS idx_community_members_user ON public.community_members(user_id, community_id);

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;