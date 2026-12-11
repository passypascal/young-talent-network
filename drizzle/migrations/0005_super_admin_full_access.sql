CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_admin')
$$;
REVOKE EXECUTE ON FUNCTION public.is_super_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated, service_role;

DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT table_name FROM information_schema.tables
           WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name <> 'admin_audit_log'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Super admin full access" ON public.%I', t);
    EXECUTE format('CREATE POLICY "Super admin full access" ON public.%I FOR ALL TO authenticated USING ((select public.is_super_admin())) WITH CHECK ((select public.is_super_admin()))', t);
  END LOOP;
END $$;

CREATE POLICY "Super admin reads audit log" ON public.admin_audit_log FOR SELECT TO authenticated USING ((select public.is_super_admin()));

CREATE POLICY "Super admin manages all files" ON storage.objects FOR ALL TO authenticated
  USING ((select public.is_super_admin())) WITH CHECK ((select public.is_super_admin()));

CREATE OR REPLACE FUNCTION public.community_role(_community uuid)
 RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN public.is_super_admin() THEN 'admin'
    WHEN EXISTS (SELECT 1 FROM public.communities WHERE id = _community AND creator_id = auth.uid()) THEN 'admin'
    ELSE (SELECT role FROM public.community_members WHERE community_id = _community AND user_id = auth.uid()) END $function$;

CREATE OR REPLACE FUNCTION public.trg_community_post()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.community_id IS NOT NULL THEN
    IF NOT public.is_super_admin()
       AND NOT EXISTS (SELECT 1 FROM public.community_members WHERE community_id = NEW.community_id AND user_id = NEW.user_id)
       AND NOT EXISTS (SELECT 1 FROM public.communities WHERE id = NEW.community_id AND creator_id = NEW.user_id) THEN
      RAISE EXCEPTION 'Only members can post in this community';
    END IF;
    UPDATE public.communities SET last_activity_at = now() WHERE id = NEW.community_id;
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.enforce_user_category_limit()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_super_admin() AND (SELECT COUNT(*) FROM public.user_yat_categories WHERE user_id = NEW.user_id) >= 3 THEN
    RAISE EXCEPTION 'A user can select at most 3 categories';
  END IF;
  RETURN NEW;
END;
$function$;

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'super_admin' FROM public.profiles WHERE lower(email) = 'fotsotjp@mail.ru'
ON CONFLICT (user_id, role) DO NOTHING;