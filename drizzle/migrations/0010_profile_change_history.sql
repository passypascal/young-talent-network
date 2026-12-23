CREATE TABLE public.profile_change_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  actor_id uuid,
  actor_role text NOT NULL,
  section text NOT NULL,
  item_id uuid,
  action text NOT NULL CHECK (action IN ('insert','update','delete')),
  changed_fields text[] NOT NULL DEFAULT '{}',
  before jsonb,
  after jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX profile_change_history_profile_idx ON public.profile_change_history (profile_id, created_at DESC);

GRANT SELECT ON public.profile_change_history TO authenticated;
GRANT ALL ON public.profile_change_history TO service_role;
ALTER TABLE public.profile_change_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super admin and owner read profile history" ON public.profile_change_history
  FOR SELECT TO authenticated
  USING ((SELECT public.is_super_admin()) OR profile_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.log_profile_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _strip text[] := ARRAY['email','phone'];
  _ignore text[] := ARRAY['updated_at','platform_rating','rating_count'];
  _old jsonb; _new jsonb; _row jsonb;
  _owner uuid; _role text; _fields text[] := '{}'; _what text;
BEGIN
  IF _uid IS NULL THEN RETURN NULL; END IF;
  IF TG_OP <> 'INSERT' THEN _old := to_jsonb(OLD); END IF;
  IF TG_OP <> 'DELETE' THEN _new := to_jsonb(NEW); END IF;
  _row := COALESCE(_new, _old);
  _owner := (_row->>TG_ARGV[0])::uuid;
  IF _owner IS NULL OR _owner = _uid THEN RETURN NULL; END IF;
  _role := CASE WHEN public.is_super_admin() THEN 'super_admin' WHEN public.has_role(_uid, 'admin') THEN 'admin' END;
  IF _role IS NULL THEN RETURN NULL; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _owner) THEN RETURN NULL; END IF;
  IF TG_OP = 'UPDATE' THEN
    SELECT COALESCE(array_agg(n.key ORDER BY n.key), '{}') INTO _fields
      FROM jsonb_each(_new) n WHERE n.key <> ALL(_ignore) AND n.value IS DISTINCT FROM _old->n.key;
    IF cardinality(_fields) = 0 THEN RETURN NULL; END IF;
  END IF;
  INSERT INTO public.profile_change_history(profile_id, actor_id, actor_role, section, item_id, action, changed_fields, before, after)
  VALUES (_owner, _uid, _role, TG_TABLE_NAME, (_row->>'id')::uuid, lower(TG_OP), _fields, _old - _strip, _new - _strip);
  _what := TG_ARGV[1] || ' : ' || CASE TG_OP WHEN 'INSERT' THEN 'ajout' WHEN 'DELETE' THEN 'suppression'
            ELSE 'modification (' || array_to_string(_fields, ', ') || ')' END;
  PERFORM public.push_notification(_owner, _uid, 'profile_admin_change', 'Votre profil a été modifié par l’administration', _what, '/profile');
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.log_profile_change() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER profile_history AFTER UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.log_profile_change('id', 'Informations du profil');
CREATE TRIGGER profile_history AFTER INSERT OR UPDATE OR DELETE ON public.talent_experiences
  FOR EACH ROW EXECUTE FUNCTION public.log_profile_change('user_id', 'Expériences');
CREATE TRIGGER profile_history AFTER INSERT OR UPDATE OR DELETE ON public.talent_education
  FOR EACH ROW EXECUTE FUNCTION public.log_profile_change('user_id', 'Formations');
CREATE TRIGGER profile_history AFTER INSERT OR UPDATE OR DELETE ON public.talent_achievements
  FOR EACH ROW EXECUTE FUNCTION public.log_profile_change('user_id', 'Réalisations');
CREATE TRIGGER profile_history AFTER INSERT OR UPDATE OR DELETE ON public.talent_resumes
  FOR EACH ROW EXECUTE FUNCTION public.log_profile_change('user_id', 'CV');
CREATE TRIGGER profile_history AFTER INSERT OR UPDATE OR DELETE ON public.talent_media
  FOR EACH ROW EXECUTE FUNCTION public.log_profile_change('user_id', 'Médias et documents');