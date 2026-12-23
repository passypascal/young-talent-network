-- ===== helpers =====
CREATE OR REPLACE FUNCTION public.is_employer() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT auth.uid() IS NOT NULL AND (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND user_type IN ('organization','agent'))
    OR public.can_manage_content())
$$;
GRANT EXECUTE ON FUNCTION public.is_employer() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_verified_org(_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p JOIN public.profile_badges b ON b.user_id = p.id AND b.badge_type = 'organization'
                 WHERE p.id = _id AND p.user_type = 'organization')
$$;
REVOKE EXECUTE ON FUNCTION public.is_verified_org(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_verified_org(uuid) TO authenticated, service_role;

-- ===== CV items: visibility + source =====
ALTER TABLE public.talent_experiences
  ADD COLUMN visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','employers','private')),
  ADD COLUMN source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','yat_learning','yat_work','yat_events')),
  ADD COLUMN source_ref uuid,
  ADD COLUMN organization_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.talent_education
  ADD COLUMN visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','employers','private')),
  ADD COLUMN source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','yat_learning','yat_work','yat_events')),
  ADD COLUMN source_ref uuid;
ALTER TABLE public.talent_achievements
  ADD COLUMN visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','employers','private')),
  ADD COLUMN source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','yat_learning','yat_work','yat_events')),
  ADD COLUMN source_ref uuid;

CREATE UNIQUE INDEX talent_experiences_source_uniq ON public.talent_experiences (user_id, source, source_ref) WHERE source_ref IS NOT NULL;
CREATE UNIQUE INDEX talent_education_source_uniq ON public.talent_education (user_id, source, source_ref) WHERE source_ref IS NOT NULL;
CREATE UNIQUE INDEX talent_achievements_source_uniq ON public.talent_achievements (user_id, source, source_ref) WHERE source_ref IS NOT NULL;
CREATE INDEX talent_experiences_org_user_idx ON public.talent_experiences (organization_user_id);

DROP POLICY IF EXISTS "Experiences viewable by everyone" ON public.talent_experiences;
CREATE POLICY "Experiences viewable per visibility" ON public.talent_experiences FOR SELECT
  USING (visibility = 'public' OR user_id = (SELECT auth.uid()) OR (visibility = 'employers' AND (SELECT public.is_employer())));
DROP POLICY IF EXISTS "Education viewable by everyone" ON public.talent_education;
CREATE POLICY "Education viewable per visibility" ON public.talent_education FOR SELECT
  USING (visibility = 'public' OR user_id = (SELECT auth.uid()) OR (visibility = 'employers' AND (SELECT public.is_employer())));
DROP POLICY IF EXISTS "Achievements viewable by everyone" ON public.talent_achievements;
CREATE POLICY "Achievements viewable per visibility" ON public.talent_achievements FOR SELECT
  USING (visibility = 'public' OR user_id = (SELECT auth.uid()) OR (visibility = 'employers' AND (SELECT public.is_employer())));

CREATE OR REPLACE FUNCTION public.guard_cv_item() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _ok boolean := false;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF (NEW.source IS DISTINCT FROM OLD.source OR NEW.source_ref IS DISTINCT FROM OLD.source_ref) AND NOT public.is_super_admin() THEN
      RAISE EXCEPTION 'The source of a CV item cannot be changed';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.source = 'manual' THEN NEW.source_ref := NULL; RETURN NEW; END IF;
  IF NEW.source_ref IS NULL THEN RAISE EXCEPTION 'A YAT source needs its record'; END IF;
  IF NEW.source = 'yat_learning' THEN
    SELECT EXISTS (SELECT 1 FROM public.course_enrollments WHERE id = NEW.source_ref AND student_id = NEW.user_id AND completed) INTO _ok;
  ELSIF NEW.source = 'yat_work' THEN
    SELECT EXISTS (SELECT 1 FROM public.job_applications WHERE id = NEW.source_ref AND applicant_id = NEW.user_id AND status = 'accepted') INTO _ok;
  ELSIF NEW.source = 'yat_events' THEN
    SELECT EXISTS (SELECT 1 FROM public.event_attendees a JOIN public.events e ON e.id = a.event_id
                   WHERE a.id = NEW.source_ref AND a.user_id = NEW.user_id AND e.start_date < now()) INTO _ok;
  END IF;
  IF NOT _ok THEN RAISE EXCEPTION 'This item does not match a YAT record of this member'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_cv_item BEFORE INSERT OR UPDATE ON public.talent_experiences FOR EACH ROW EXECUTE FUNCTION public.guard_cv_item();
CREATE TRIGGER guard_cv_item BEFORE INSERT OR UPDATE ON public.talent_education FOR EACH ROW EXECUTE FUNCTION public.guard_cv_item();
CREATE TRIGGER guard_cv_item BEFORE INSERT OR UPDATE ON public.talent_achievements FOR EACH ROW EXECUTE FUNCTION public.guard_cv_item();

CREATE OR REPLACE FUNCTION public.cv_item_summary(_type text, _id uuid)
RETURNS TABLE(title text, org text, period text, owner uuid, visibility text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT e.title, e.organization, concat_ws(' – ', to_char(e.start_date,'MM/YYYY'), CASE WHEN e.is_current THEN '…' ELSE to_char(e.end_date,'MM/YYYY') END), e.user_id, e.visibility
    FROM public.talent_experiences e WHERE _type = 'experience' AND e.id = _id
  UNION ALL
  SELECT COALESCE(NULLIF(concat_ws(' · ', d.degree, d.field_of_study), ''), d.institution), d.institution,
         concat_ws(' – ', d.start_year::text, CASE WHEN d.is_current THEN '…' ELSE d.end_year::text END), d.user_id, d.visibility
    FROM public.talent_education d WHERE _type = 'education' AND d.id = _id
  UNION ALL
  SELECT a.title, NULL, to_char(a.date,'MM/YYYY'), a.user_id, a.visibility
    FROM public.talent_achievements a WHERE _type = 'achievement' AND a.id = _id
$$;
REVOKE EXECUTE ON FUNCTION public.cv_item_summary(text, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.cv_item_visibility(_type text, _id uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT s.visibility FROM public.cv_item_summary(_type, _id) s
$$;
GRANT EXECUTE ON FUNCTION public.cv_item_visibility(text, uuid) TO anon, authenticated, service_role;

-- ===== work preferences =====
CREATE TABLE public.talent_work_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  visible_to_employers boolean NOT NULL DEFAULT false,
  visible_since timestamptz,
  desired_roles text[] NOT NULL DEFAULT '{}',
  contract_types text[] NOT NULL DEFAULT '{}',
  work_modes text[] NOT NULL DEFAULT '{}',
  preferred_locations text[] NOT NULL DEFAULT '{}',
  open_to_relocation boolean NOT NULL DEFAULT false,
  available_from date,
  experience_years integer CHECK (experience_years IS NULL OR (experience_years >= 0 AND experience_years <= 80)),
  salary_expectation text,
  share_skills boolean NOT NULL DEFAULT true,
  share_languages boolean NOT NULL DEFAULT true,
  share_availability boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.talent_work_preferences TO authenticated;
GRANT ALL ON public.talent_work_preferences TO service_role;
ALTER TABLE public.talent_work_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read own work preferences" ON public.talent_work_preferences FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Members add own work preferences" ON public.talent_work_preferences FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Members update own work preferences" ON public.talent_work_preferences FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Members delete own work preferences" ON public.talent_work_preferences FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Super admin full access" ON public.talent_work_preferences FOR ALL TO authenticated USING ((SELECT public.is_super_admin())) WITH CHECK ((SELECT public.is_super_admin()));

CREATE OR REPLACE FUNCTION public.trg_work_preferences() RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  NEW.updated_at := now();
  IF NOT NEW.visible_to_employers THEN NEW.visible_since := NULL;
  ELSIF TG_OP = 'INSERT' OR NOT OLD.visible_to_employers THEN NEW.visible_since := now();
  ELSE NEW.visible_since := OLD.visible_since; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER work_preferences_touch BEFORE INSERT OR UPDATE ON public.talent_work_preferences FOR EACH ROW EXECUTE FUNCTION public.trg_work_preferences();

-- ===== verification of CV declarations =====
CREATE TABLE public.cv_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_type text NOT NULL CHECK (item_type IN ('experience','education','achievement')),
  item_id uuid NOT NULL,
  organization_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  organization_name text NOT NULL CHECK (char_length(organization_name) BETWEEN 1 AND 160),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reason text CHECK (reason IS NULL OR char_length(reason) <= 500),
  decided_by uuid,
  decided_role text CHECK (decided_role IS NULL OR decided_role IN ('organization','yat_team')),
  decided_at timestamptz,
  contest_note text CHECK (contest_note IS NULL OR char_length(contest_note) <= 1000),
  contested_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (item_type, item_id)
);
CREATE INDEX cv_verifications_talent_idx ON public.cv_verifications (talent_id);
CREATE INDEX cv_verifications_org_idx ON public.cv_verifications (organization_user_id);
GRANT SELECT ON public.cv_verifications TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cv_verifications TO authenticated;
GRANT ALL ON public.cv_verifications TO service_role;
ALTER TABLE public.cv_verifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public sees approved verifications of public items" ON public.cv_verifications FOR SELECT TO anon
  USING (status = 'approved' AND public.cv_item_visibility(item_type, item_id) = 'public');
CREATE POLICY "Members see permitted verifications" ON public.cv_verifications FOR SELECT TO authenticated
  USING (talent_id = (SELECT auth.uid()) OR organization_user_id = (SELECT auth.uid()) OR (SELECT public.can_manage_content())
         OR (status = 'approved' AND (public.cv_item_visibility(item_type, item_id) = 'public'
              OR (public.cv_item_visibility(item_type, item_id) = 'employers' AND (SELECT public.is_employer())))));
CREATE POLICY "Super admin full access" ON public.cv_verifications FOR ALL TO authenticated USING ((SELECT public.is_super_admin())) WITH CHECK ((SELECT public.is_super_admin()));

CREATE TABLE public.cv_verification_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_id uuid NOT NULL REFERENCES public.cv_verifications(id) ON DELETE CASCADE,
  actor_id uuid,
  actor_role text NOT NULL,
  action text NOT NULL CHECK (action IN ('requested','approved','rejected','contested','corrected')),
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX cv_verification_events_verif_idx ON public.cv_verification_events (verification_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cv_verification_events TO authenticated;
GRANT ALL ON public.cv_verification_events TO service_role;
ALTER TABLE public.cv_verification_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Parties and staff read verification history" ON public.cv_verification_events FOR SELECT TO authenticated
  USING ((SELECT public.can_manage_content()) OR verification_id IN (
    SELECT v.id FROM public.cv_verifications v WHERE v.talent_id = (SELECT auth.uid()) OR v.organization_user_id = (SELECT auth.uid())));
CREATE POLICY "Super admin full access" ON public.cv_verification_events FOR ALL TO authenticated USING ((SELECT public.is_super_admin())) WITH CHECK ((SELECT public.is_super_admin()));

CREATE OR REPLACE FUNCTION public.trg_cv_item_changed() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _type text := TG_ARGV[0]; _vid uuid; _skip text[] := ARRAY['visibility','updated_at','description'];
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.cv_verifications WHERE item_type = _type AND item_id = OLD.id;
    RETURN OLD;
  END IF;
  IF (to_jsonb(NEW) - _skip) IS DISTINCT FROM (to_jsonb(OLD) - _skip) THEN
    UPDATE public.cv_verifications SET status = 'pending', decided_by = NULL, decided_role = NULL, decided_at = NULL, reason = NULL, contested_at = NULL, updated_at = now()
      WHERE item_type = _type AND item_id = NEW.id AND status <> 'pending' RETURNING id INTO _vid;
    IF _vid IS NOT NULL THEN
      INSERT INTO public.cv_verification_events(verification_id, actor_id, actor_role, action) VALUES (_vid, auth.uid(), 'talent', 'corrected');
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER cv_item_changed AFTER UPDATE OR DELETE ON public.talent_experiences FOR EACH ROW EXECUTE FUNCTION public.trg_cv_item_changed('experience');
CREATE TRIGGER cv_item_changed AFTER UPDATE OR DELETE ON public.talent_education FOR EACH ROW EXECUTE FUNCTION public.trg_cv_item_changed('education');
CREATE TRIGGER cv_item_changed AFTER UPDATE OR DELETE ON public.talent_achievements FOR EACH ROW EXECUTE FUNCTION public.trg_cv_item_changed('achievement');

CREATE OR REPLACE FUNCTION public.request_cv_verification(_item_type text, _item_id uuid, _org_user_id uuid, _org_name text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _uid uuid := auth.uid(); _owner uuid; _title text; _name text; _vid uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _item_type NOT IN ('experience','education','achievement') THEN RAISE EXCEPTION 'Unknown item type'; END IF;
  SELECT s.owner, s.title INTO _owner, _title FROM public.cv_item_summary(_item_type, _item_id) s;
  IF _owner IS NULL OR _owner <> _uid THEN RAISE EXCEPTION 'Item not found'; END IF;
  IF _org_user_id IS NOT NULL THEN
    IF _org_user_id = _uid THEN RAISE EXCEPTION 'You cannot verify your own declaration'; END IF;
    IF NOT public.is_verified_org(_org_user_id) THEN RAISE EXCEPTION 'This organization is not in the verified directory'; END IF;
    SELECT name INTO _name FROM public.profiles WHERE id = _org_user_id;
  ELSE
    _name := left(NULLIF(trim(COALESCE(_org_name, '')), ''), 160);
    IF _name IS NULL THEN RAISE EXCEPTION 'Organization name required'; END IF;
  END IF;
  INSERT INTO public.cv_verifications(talent_id, item_type, item_id, organization_user_id, organization_name)
  VALUES (_uid, _item_type, _item_id, _org_user_id, _name)
  ON CONFLICT (item_type, item_id) DO UPDATE SET organization_user_id = EXCLUDED.organization_user_id, organization_name = EXCLUDED.organization_name,
    status = 'pending', reason = NULL, decided_by = NULL, decided_role = NULL, decided_at = NULL, contest_note = NULL, contested_at = NULL, updated_at = now()
  RETURNING id INTO _vid;
  INSERT INTO public.cv_verification_events(verification_id, actor_id, actor_role, action, note) VALUES (_vid, _uid, 'talent', 'requested', _name);
  IF _org_user_id IS NOT NULL THEN
    PERFORM public.push_notification(_org_user_id, _uid, 'verification', 'Demande de vérification',
      public.actor_name(_uid) || ' vous demande de confirmer « ' || COALESCE(_title, '') || ' »', '/work/employer?tab=verifications');
  END IF;
  RETURN _vid;
END $$;

CREATE OR REPLACE FUNCTION public.decide_cv_verification(_id uuid, _approve boolean, _reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _uid uuid := auth.uid(); _v public.cv_verifications%ROWTYPE; _role text; _why text := NULLIF(trim(COALESCE(_reason, '')), '');
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT * INTO _v FROM public.cv_verifications WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF _v.talent_id = _uid THEN RAISE EXCEPTION 'You cannot decide on your own declaration'; END IF;
  IF public.can_manage_content() THEN _role := 'yat_team';
  ELSIF _v.organization_user_id = _uid AND public.is_verified_org(_uid) THEN
    IF _v.contested_at IS NOT NULL THEN RAISE EXCEPTION 'This request is being reviewed by the YAT team'; END IF;
    _role := 'organization';
  ELSE RAISE EXCEPTION 'Not authorized'; END IF;
  IF NOT _approve AND _why IS NULL THEN RAISE EXCEPTION 'A reason is required to refuse'; END IF;
  UPDATE public.cv_verifications SET status = CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,
    reason = CASE WHEN _approve THEN NULL ELSE left(_why, 500) END, decided_by = _uid, decided_role = _role, decided_at = now(), contested_at = NULL, updated_at = now()
  WHERE id = _id;
  INSERT INTO public.cv_verification_events(verification_id, actor_id, actor_role, action, note)
  VALUES (_id, _uid, _role, CASE WHEN _approve THEN 'approved' ELSE 'rejected' END, left(_why, 500));
  PERFORM public.push_notification(_v.talent_id, _uid, 'verification',
    CASE WHEN _approve THEN 'Déclaration confirmée' ELSE 'Déclaration non approuvée' END,
    _v.organization_name || CASE WHEN _approve THEN ' a confirmé un élément de votre CV' ELSE ' : un élément de votre CV n''a pas été approuvé' END, '/work/cv');
END $$;

CREATE OR REPLACE FUNCTION public.contest_cv_verification(_id uuid, _note text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _uid uuid := auth.uid(); _v public.cv_verifications%ROWTYPE; _n text := NULLIF(trim(COALESCE(_note, '')), '');
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT * INTO _v FROM public.cv_verifications WHERE id = _id FOR UPDATE;
  IF NOT FOUND OR _v.talent_id <> _uid THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF _v.status <> 'rejected' THEN RAISE EXCEPTION 'Only a refused declaration can be contested'; END IF;
  IF _n IS NULL THEN RAISE EXCEPTION 'Explain why you contest this decision'; END IF;
  UPDATE public.cv_verifications SET status = 'pending', contest_note = left(_n, 1000), contested_at = now(), updated_at = now() WHERE id = _id;
  INSERT INTO public.cv_verification_events(verification_id, actor_id, actor_role, action, note) VALUES (_id, _uid, 'talent', 'contested', left(_n, 1000));
END $$;

CREATE OR REPLACE FUNCTION public.cv_verification_queue(_scope text)
RETURNS TABLE(id uuid, item_type text, item_id uuid, talent_id uuid, talent_name text, title text, period text, organization_name text, organization_user_id uuid,
              status text, reason text, contest_note text, contested_at timestamptz, created_at timestamptz, decided_at timestamptz, decided_role text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
#variable_conflict use_column
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _scope NOT IN ('admin','org') THEN RAISE EXCEPTION 'Unknown scope'; END IF;
  IF _scope = 'admin' AND NOT public.can_manage_content() THEN RAISE EXCEPTION 'Not authorized'; END IF;
  RETURN QUERY
  SELECT v.id, v.item_type, v.item_id, v.talent_id, p.name, s.title, s.period, v.organization_name, v.organization_user_id,
         v.status, v.reason, v.contest_note, v.contested_at, v.created_at, v.decided_at, v.decided_role
  FROM public.cv_verifications v JOIN public.profiles p ON p.id = v.talent_id
  LEFT JOIN LATERAL public.cv_item_summary(v.item_type, v.item_id) s ON true
  WHERE _scope = 'admin' OR v.organization_user_id = auth.uid()
  ORDER BY v.created_at DESC, v.id LIMIT 200;
END $$;

-- ===== job postings =====
ALTER TABLE public.job_postings
  ADD COLUMN required_skills text[] NOT NULL DEFAULT '{}',
  ADD COLUMN experience_level text,
  ADD COLUMN min_experience_years integer CHECK (min_experience_years IS NULL OR (min_experience_years >= 0 AND min_experience_years <= 60)),
  ADD COLUMN work_mode text CHECK (work_mode IS NULL OR work_mode IN ('onsite','remote','hybrid')),
  ADD COLUMN country text,
  ADD COLUMN city text,
  ADD COLUMN start_availability text;
DROP POLICY IF EXISTS "Job postings viewable by everyone" ON public.job_postings;
CREATE POLICY "Published job postings viewable, drafts by owner" ON public.job_postings FOR SELECT
  USING (status IS DISTINCT FROM 'draft' OR organization_id = (SELECT auth.uid()));
CREATE POLICY "Organizations can delete their job postings" ON public.job_postings FOR DELETE TO authenticated
  USING (organization_id = (SELECT auth.uid()));
CREATE INDEX IF NOT EXISTS job_postings_org_idx ON public.job_postings (organization_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.set_job_application_status(_id uuid, _status text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _uid uuid := auth.uid(); _applicant uuid; _owner uuid; _title text; _current text;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT a.applicant_id, j.organization_id, j.title, a.status INTO _applicant, _owner, _title, _current
    FROM public.job_applications a JOIN public.job_postings j ON j.id = a.job_id WHERE a.id = _id;
  IF _applicant IS NULL THEN RAISE EXCEPTION 'Application not found'; END IF;
  IF _owner = _uid OR public.can_manage_content() THEN
    IF _status NOT IN ('pending','reviewing','shortlisted','interview','accepted','rejected') THEN RAISE EXCEPTION 'Unknown status'; END IF;
    IF _current = 'withdrawn' THEN RAISE EXCEPTION 'The candidate withdrew this application'; END IF;
    UPDATE public.job_applications SET status = _status, updated_at = now() WHERE id = _id;
    PERFORM public.push_notification(_applicant, _uid, 'opportunity', 'Candidature mise à jour',
      'Votre candidature à « ' || _title || ' » a changé de statut', '/work/cv?tab=tracking');
  ELSIF _applicant = _uid THEN
    IF _status <> 'withdrawn' THEN RAISE EXCEPTION 'You can only withdraw your application'; END IF;
    UPDATE public.job_applications SET status = 'withdrawn', updated_at = now() WHERE id = _id;
  ELSE RAISE EXCEPTION 'Not authorized'; END IF;
END $$;

-- ===== invitations and spontaneous applications =====
CREATE TABLE public.work_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('invitation','spontaneous')),
  employer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  talent_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  job_id uuid REFERENCES public.job_postings(id) ON DELETE SET NULL,
  message text NOT NULL DEFAULT '' CHECK (char_length(message) <= 1000),
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','accepted','declined','withdrawn')),
  responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (employer_id <> talent_id)
);
CREATE UNIQUE INDEX work_contacts_open_uniq ON public.work_contacts (kind, employer_id, talent_id, COALESCE(job_id, '00000000-0000-0000-0000-000000000000'::uuid)) WHERE status = 'sent';
CREATE INDEX work_contacts_employer_idx ON public.work_contacts (employer_id, created_at DESC);
CREATE INDEX work_contacts_talent_idx ON public.work_contacts (talent_id, created_at DESC);
CREATE INDEX work_contacts_job_idx ON public.work_contacts (job_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.work_contacts TO authenticated;
GRANT ALL ON public.work_contacts TO service_role;
ALTER TABLE public.work_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Parties read their work contacts" ON public.work_contacts FOR SELECT TO authenticated
  USING (employer_id = (SELECT auth.uid()) OR talent_id = (SELECT auth.uid()));
CREATE POLICY "Senders create work contacts" ON public.work_contacts FOR INSERT TO authenticated
  WITH CHECK ((kind = 'invitation' AND employer_id = (SELECT auth.uid())) OR (kind = 'spontaneous' AND talent_id = (SELECT auth.uid())));
CREATE POLICY "Super admin full access" ON public.work_contacts FOR ALL TO authenticated USING ((SELECT public.is_super_admin())) WITH CHECK ((SELECT public.is_super_admin()));

CREATE OR REPLACE FUNCTION public.trg_work_contact_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  NEW.status := 'sent'; NEW.responded_at := NULL; NEW.created_at := now(); NEW.updated_at := now();
  IF NEW.kind = 'invitation' THEN
    IF NOT public.is_employer() THEN RAISE EXCEPTION 'Only employers can invite talents'; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.talent_work_preferences WHERE user_id = NEW.talent_id AND visible_to_employers) THEN
      RAISE EXCEPTION 'This talent is not visible to employers'; END IF;
    IF NEW.job_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.job_postings WHERE id = NEW.job_id AND organization_id = NEW.employer_id) THEN
      RAISE EXCEPTION 'This job posting is not yours'; END IF;
  ELSE
    NEW.job_id := NULL;
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = NEW.employer_id AND user_type IN ('organization','agent')) THEN
      RAISE EXCEPTION 'Spontaneous applications go to an organization or an agent'; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER work_contact_guard BEFORE INSERT ON public.work_contacts FOR EACH ROW EXECUTE FUNCTION public.trg_work_contact_guard();

CREATE OR REPLACE FUNCTION public.trg_notify_work_contact() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.kind = 'invitation' THEN
    PERFORM public.push_notification(NEW.talent_id, NEW.employer_id, 'opportunity', 'Invitation d''un employeur',
      public.actor_name(NEW.employer_id) || ' souhaite échanger avec vous', '/work/cv?tab=tracking');
  ELSE
    PERFORM public.push_notification(NEW.employer_id, NEW.talent_id, 'opportunity', 'Candidature volontaire',
      public.actor_name(NEW.talent_id) || ' vous a envoyé une candidature volontaire', '/work/employer?tab=contacts');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER notify_work_contact AFTER INSERT ON public.work_contacts FOR EACH ROW EXECUTE FUNCTION public.trg_notify_work_contact();

CREATE OR REPLACE FUNCTION public.respond_work_contact(_id uuid, _status text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _uid uuid := auth.uid(); _c public.work_contacts%ROWTYPE; _sender uuid; _recipient uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT * INTO _c FROM public.work_contacts WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Not found'; END IF;
  IF _c.status <> 'sent' THEN RAISE EXCEPTION 'This request was already answered'; END IF;
  IF _c.kind = 'invitation' THEN _sender := _c.employer_id; _recipient := _c.talent_id;
  ELSE _sender := _c.talent_id; _recipient := _c.employer_id; END IF;
  IF _uid = _recipient AND _status IN ('accepted','declined') THEN
    UPDATE public.work_contacts SET status = _status, responded_at = now(), updated_at = now() WHERE id = _id;
    PERFORM public.push_notification(_sender, _uid, 'opportunity',
      CASE WHEN _status = 'accepted' THEN 'Demande acceptée' ELSE 'Demande déclinée' END,
      public.actor_name(_uid) || CASE WHEN _status = 'accepted' THEN ' a accepté votre demande' ELSE ' a décliné votre demande' END,
      CASE WHEN _c.kind = 'invitation' THEN '/work/employer?tab=contacts' ELSE '/work/cv?tab=tracking' END);
  ELSIF _uid = _sender AND _status = 'withdrawn' THEN
    UPDATE public.work_contacts SET status = 'withdrawn', responded_at = now(), updated_at = now() WHERE id = _id;
  ELSE RAISE EXCEPTION 'Not authorized'; END IF;
END $$;

-- ===== employer search over talents who chose to be visible =====
CREATE OR REPLACE FUNCTION public.employer_talent_search(_skills text[] DEFAULT '{}', _q text DEFAULT NULL, _country text DEFAULT NULL, _work_mode text DEFAULT NULL,
  _contract_type text DEFAULT NULL, _availability text DEFAULT NULL, _limit integer DEFAULT 20, _offset integer DEFAULT 0)
RETURNS TABLE(id uuid, name text, avatar_url text, professional_title text, city text, country text, availability text, available_from date, languages text[], skills text[],
              desired_roles text[], contract_types text[], work_modes text[], experience_years integer, experience_count integer, verified_count integer, matched_skills integer, total_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
#variable_conflict use_column
DECLARE _term text := NULLIF(trim(COALESCE(_q, '')), '');
BEGIN
  IF NOT public.is_employer() THEN RAISE EXCEPTION 'Reserved to employers'; END IF;
  RETURN QUERY
  WITH base AS (
    SELECT p.id AS b_id, p.name AS b_name, p.avatar_url AS b_avatar, p.professional_title AS b_title, p.city AS b_city, p.country AS b_country,
      CASE WHEN w.share_availability THEN p.availability END AS b_availability,
      CASE WHEN w.share_availability THEN w.available_from END AS b_from,
      CASE WHEN w.share_languages THEN COALESCE(p.languages, '{}') ELSE '{}'::text[] END AS b_languages,
      CASE WHEN w.share_skills THEN COALESCE((SELECT array_agg(s.name ORDER BY s.name) FROM public.user_skills us JOIN public.skills s ON s.id = us.skill_id WHERE us.user_id = p.id), '{}') ELSE '{}'::text[] END AS b_skills,
      w.desired_roles AS b_roles, w.contract_types AS b_contracts, w.work_modes AS b_modes, w.experience_years AS b_years,
      (SELECT count(*)::int FROM public.talent_experiences e WHERE e.user_id = p.id AND e.visibility IN ('public','employers')) AS b_exp,
      (SELECT count(*)::int FROM public.cv_verifications v WHERE v.talent_id = p.id AND v.status = 'approved'
         AND public.cv_item_visibility(v.item_type, v.item_id) IN ('public','employers')) AS b_verified
    FROM public.talent_work_preferences w JOIN public.profiles p ON p.id = w.user_id
    WHERE w.visible_to_employers AND p.id <> auth.uid()
      AND (COALESCE(_country, '') = '' OR p.country ILIKE _country)
      AND (COALESCE(_work_mode, '') = '' OR _work_mode = ANY(w.work_modes))
      AND (COALESCE(_contract_type, '') = '' OR _contract_type = ANY(w.contract_types))
      AND (COALESCE(_availability, '') = '' OR (w.share_availability AND p.availability = _availability))
      AND (_term IS NULL OR p.name ILIKE '%' || _term || '%' OR p.professional_title ILIKE '%' || _term || '%'
           OR EXISTS (SELECT 1 FROM unnest(w.desired_roles) r WHERE r ILIKE '%' || _term || '%')
           OR (w.share_skills AND EXISTS (SELECT 1 FROM public.user_skills us JOIN public.skills s ON s.id = us.skill_id WHERE us.user_id = p.id AND s.name ILIKE '%' || _term || '%')))
  ), scored AS (
    SELECT b.*, (SELECT count(*)::int FROM unnest(b.b_skills) sk WHERE lower(sk) IN (SELECT lower(x) FROM unnest(COALESCE(_skills, '{}')) x)) AS b_matched FROM base b
  )
  SELECT sc.b_id, sc.b_name, sc.b_avatar, sc.b_title, sc.b_city, sc.b_country, sc.b_availability, sc.b_from, sc.b_languages, sc.b_skills,
         sc.b_roles, sc.b_contracts, sc.b_modes, sc.b_years, sc.b_exp, sc.b_verified, sc.b_matched, count(*) OVER ()
  FROM scored sc ORDER BY sc.b_matched DESC, sc.b_name, sc.b_id
  LIMIT LEAST(GREATEST(COALESCE(_limit, 20), 1), 50) OFFSET GREATEST(COALESCE(_offset, 0), 0);
END $$;

REVOKE EXECUTE ON FUNCTION public.request_cv_verification(text, uuid, uuid, text), public.decide_cv_verification(uuid, boolean, text),
  public.contest_cv_verification(uuid, text), public.cv_verification_queue(text), public.set_job_application_status(uuid, text),
  public.respond_work_contact(uuid, text), public.employer_talent_search(text[], text, text, text, text, text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_cv_verification(text, uuid, uuid, text), public.decide_cv_verification(uuid, boolean, text),
  public.contest_cv_verification(uuid, text), public.cv_verification_queue(text), public.set_job_application_status(uuid, text),
  public.respond_work_contact(uuid, text), public.employer_talent_search(text[], text, text, text, text, text, integer, integer) TO authenticated, service_role;

-- ===== audit of the verified directory =====
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'public.profile_badges'::regclass AND NOT tgisinternal AND tgfoid = 'public.log_staff_action'::regproc) THEN
    CREATE TRIGGER audit_profile_badges AFTER INSERT OR DELETE ON public.profile_badges FOR EACH ROW EXECUTE FUNCTION public.log_staff_action('user_id');
  END IF;
END $$;