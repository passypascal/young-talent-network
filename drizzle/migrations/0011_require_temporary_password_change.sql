CREATE OR REPLACE FUNCTION public.password_change_required() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT COALESCE((SELECT raw_app_meta_data @> '{"must_change_password":true}'::jsonb FROM auth.users WHERE id = auth.uid()), false) $$;
REVOKE ALL ON FUNCTION public.password_change_required() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.password_change_required() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.guard_required_password_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN IF auth.uid() IS NOT NULL AND public.password_change_required() THEN RAISE EXCEPTION 'password_change_required' USING ERRCODE = '42501'; END IF; IF TG_OP = 'DELETE' THEN RETURN OLD; END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.guard_required_password_change() FROM PUBLIC, anon, authenticated;

DO $$ DECLARE t record; BEGIN FOR t IN SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND c.relrowsecurity LOOP
EXECUTE format('CREATE POLICY "Require temporary password change" ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (SELECT public.password_change_required())) WITH CHECK (NOT (SELECT public.password_change_required()))', t.relname);
EXECUTE format('CREATE TRIGGER guard_required_password_change BEFORE INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.guard_required_password_change()', t.relname);
END LOOP; END $$;