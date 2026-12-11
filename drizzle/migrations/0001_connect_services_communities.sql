ALTER TABLE public.communities
  ADD COLUMN IF NOT EXISTS topics text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS rules text,
  ADD COLUMN IF NOT EXISTS language text,
  ADD COLUMN IF NOT EXISTS country text,
  ADD COLUMN IF NOT EXISTS last_activity_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS community_id uuid REFERENCES public.communities(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS job_id uuid REFERENCES public.job_postings(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS talent_request_id uuid REFERENCES public.talent_requests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS linked_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_posts_community ON public.posts(community_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_event ON public.posts(event_id);
CREATE INDEX IF NOT EXISTS idx_posts_course ON public.posts(course_id);
CREATE INDEX IF NOT EXISTS idx_posts_job ON public.posts(job_id);
CREATE INDEX IF NOT EXISTS idx_posts_request ON public.posts(talent_request_id);
CREATE INDEX IF NOT EXISTS idx_posts_linked_profile ON public.posts(linked_profile_id);

ALTER TABLE public.events ADD COLUMN IF NOT EXISTS community_id uuid REFERENCES public.communities(id) ON DELETE SET NULL;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS community_id uuid REFERENCES public.communities(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS skills text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.job_postings ADD COLUMN IF NOT EXISTS community_id uuid REFERENCES public.communities(id) ON DELETE SET NULL;
ALTER TABLE public.talent_requests ADD COLUMN IF NOT EXISTS community_id uuid REFERENCES public.communities(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_events_community ON public.events(community_id);
CREATE INDEX IF NOT EXISTS idx_courses_community ON public.courses(community_id);
CREATE INDEX IF NOT EXISTS idx_jobs_community ON public.job_postings(community_id);
CREATE INDEX IF NOT EXISTS idx_requests_community ON public.talent_requests(community_id);

CREATE OR REPLACE FUNCTION public.community_role(_community uuid) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN EXISTS (SELECT 1 FROM public.communities WHERE id = _community AND creator_id = auth.uid()) THEN 'admin'
    ELSE (SELECT role FROM public.community_members WHERE community_id = _community AND user_id = auth.uid()) END $$;
REVOKE EXECUTE ON FUNCTION public.community_role(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.community_role(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.community_visible(_community uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.communities c WHERE c.id = _community AND (c.is_private = false OR c.creator_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.community_members m WHERE m.community_id = c.id AND m.user_id = auth.uid()))) $$;
GRANT EXECUTE ON FUNCTION public.community_visible(uuid) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Posts viewable by everyone" ON public.posts;
CREATE POLICY "Posts viewable by everyone" ON public.posts FOR SELECT USING (community_id IS NULL OR public.community_visible(community_id));

DROP POLICY IF EXISTS "Community managers can update community" ON public.communities;
CREATE POLICY "Community managers can update community" ON public.communities FOR UPDATE TO authenticated USING (public.community_role(id) = 'admin');

DROP POLICY IF EXISTS "Managers can change member roles" ON public.community_members;
CREATE POLICY "Managers can change member roles" ON public.community_members FOR UPDATE TO authenticated
  USING (public.community_role(community_id) IN ('admin','moderator')) WITH CHECK (role IN ('admin','moderator','member'));
DROP POLICY IF EXISTS "Users can leave communities" ON public.community_members;
CREATE POLICY "Users can leave communities" ON public.community_members FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()) OR public.community_role(community_id) IN ('admin','moderator'));

-- Moderators cannot promote to admin; prevent self-assigned roles on join
CREATE OR REPLACE FUNCTION public.trg_guard_member_role() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.role IS DISTINCT FROM 'member' AND NOT EXISTS (SELECT 1 FROM public.communities WHERE id = NEW.community_id AND creator_id = NEW.user_id) THEN
      NEW.role := 'member';
    END IF;
  ELSIF NEW.role = 'admin' AND OLD.role <> 'admin' AND public.community_role(NEW.community_id) <> 'admin' THEN
    RAISE EXCEPTION 'Only community admins can grant admin role';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_member_role ON public.community_members;
CREATE TRIGGER guard_member_role BEFORE INSERT OR UPDATE OF role ON public.community_members FOR EACH ROW EXECUTE FUNCTION public.trg_guard_member_role();

CREATE OR REPLACE FUNCTION public.trg_community_post() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.community_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.community_members WHERE community_id = NEW.community_id AND user_id = NEW.user_id)
       AND NOT EXISTS (SELECT 1 FROM public.communities WHERE id = NEW.community_id AND creator_id = NEW.user_id) THEN
      RAISE EXCEPTION 'Only members can post in this community';
    END IF;
    UPDATE public.communities SET last_activity_at = now() WHERE id = NEW.community_id;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS community_post ON public.posts;
CREATE TRIGGER community_post BEFORE INSERT ON public.posts FOR EACH ROW EXECUTE FUNCTION public.trg_community_post();

CREATE OR REPLACE FUNCTION public.trg_community_member_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c record; cid uuid;
BEGIN
  cid := COALESCE(NEW.community_id, OLD.community_id);
  UPDATE public.communities SET members_count = (SELECT count(*) FROM public.community_members WHERE community_id = cid), last_activity_at = now() WHERE id = cid;
  IF TG_OP = 'INSERT' THEN
    SELECT creator_id, name INTO c FROM public.communities WHERE id = NEW.community_id;
    PERFORM public.push_notification(c.creator_id, NEW.user_id, 'community', 'Nouveau membre', public.actor_name(NEW.user_id) || ' a rejoint « ' || c.name || ' »', '/communities/' || NEW.community_id);
  END IF;
  RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION public.trg_notify_post_like() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p record;
BEGIN
  SELECT user_id, community_id INTO p FROM public.posts WHERE id = NEW.post_id;
  PERFORM public.push_notification(p.user_id, NEW.user_id, 'like', 'Nouveau j''aime', public.actor_name(NEW.user_id) || ' aime votre publication',
    CASE WHEN p.community_id IS NOT NULL THEN '/communities/' || p.community_id ELSE '/feed' END);
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.trg_notify_comment() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p record;
BEGIN
  SELECT user_id, community_id INTO p FROM public.posts WHERE id = NEW.post_id;
  PERFORM public.push_notification(p.user_id, NEW.user_id, 'comment', 'Nouveau commentaire', public.actor_name(NEW.user_id) || ' a commenté votre publication',
    CASE WHEN p.community_id IS NOT NULL THEN '/communities/' || p.community_id ELSE '/feed' END);
  RETURN NEW;
END $$;