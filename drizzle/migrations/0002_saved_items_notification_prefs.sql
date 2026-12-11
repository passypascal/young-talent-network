CREATE TABLE IF NOT EXISTS public.saved_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_type text NOT NULL CHECK (item_type IN ('post','talent','event','course','job','request','media')),
  item_id uuid NOT NULL,
  title text,
  link text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_type, item_id)
);
ALTER TABLE public.saved_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own saved" ON public.saved_items FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users add own saved" ON public.saved_items FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users remove own saved" ON public.saved_items FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX IF NOT EXISTS idx_saved_items_user ON public.saved_items(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  muted_types text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own prefs" ON public.notification_preferences FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users insert own prefs" ON public.notification_preferences FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users update own prefs" ON public.notification_preferences FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.push_notification(_user uuid, _actor uuid, _type text, _title text, _message text, _link text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _user IS NULL OR _user = _actor THEN RETURN; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _user) THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM public.notification_preferences WHERE user_id = _user AND _type = ANY(muted_types)) THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM public.notifications WHERE user_id = _user AND type = _type AND title = _title
             AND message IS NOT DISTINCT FROM _message AND created_at > now() - interval '10 minutes') THEN RETURN; END IF;
  INSERT INTO public.notifications(user_id, type, title, message, link) VALUES (_user, _type, _title, _message, _link);
END $$;
REVOKE EXECUTE ON FUNCTION public.push_notification(uuid,uuid,text,text,text,text) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.trg_notify_event_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a record;
BEGIN
  IF NEW.start_date IS DISTINCT FROM OLD.start_date OR NEW.location IS DISTINCT FROM OLD.location THEN
    FOR a IN SELECT user_id FROM public.event_attendees WHERE event_id = NEW.id LOOP
      PERFORM public.push_notification(a.user_id, NEW.organizer_id, 'event', 'Événement modifié', '« ' || NEW.title || ' » a changé de date ou de lieu', '/events?event=' || NEW.id);
    END LOOP;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS notify_event_change ON public.events;
CREATE TRIGGER notify_event_change AFTER UPDATE OF start_date, location ON public.events FOR EACH ROW EXECUTE FUNCTION public.trg_notify_event_change();