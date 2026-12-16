CREATE TABLE public.assistant_action_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  action text NOT NULL CHECK (action IN ('navigate','search','update_profile','compose_post','compose_product','compose_event','admin_stats','unavailable')),
  detail text NOT NULL DEFAULT '' CHECK (char_length(detail) <= 300),
  status text NOT NULL CHECK (status IN ('done','failed','cancelled','denied','unavailable')),
  result_path text CHECK (result_path IS NULL OR (result_path LIKE '/%' AND char_length(result_path) <= 300)),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX assistant_action_log_user_idx ON public.assistant_action_log (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.assistant_action_log TO authenticated;
GRANT ALL ON public.assistant_action_log TO service_role;
ALTER TABLE public.assistant_action_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own assistant actions" ON public.assistant_action_log FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users add own assistant actions" ON public.assistant_action_log FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Users clear own assistant actions" ON public.assistant_action_log FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Super admin full access" ON public.assistant_action_log FOR ALL TO authenticated USING ((SELECT public.is_super_admin())) WITH CHECK ((SELECT public.is_super_admin()));