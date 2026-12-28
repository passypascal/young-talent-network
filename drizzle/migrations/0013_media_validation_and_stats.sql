ALTER TABLE public.talent_media ADD COLUMN IF NOT EXISTS subtitle_url text;
CREATE OR REPLACE FUNCTION public.guard_media_privacy() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,storage AS $$ DECLARE obj record; p text; max_size bigint; expected text; BEGIN IF NEW.visibility<>'public' AND NEW.storage_path IS NULL THEN RAISE EXCEPTION 'Private media requires protected storage'; END IF;
IF NEW.storage_path IS NOT NULL THEN
 IF split_part(NEW.storage_path,'/',1)<>NEW.user_id::text THEN RAISE EXCEPTION 'Invalid media owner path'; END IF;
 SELECT metadata INTO obj FROM storage.objects WHERE bucket_id='media-private' AND name=NEW.storage_path; IF NOT FOUND THEN RAISE EXCEPTION 'Protected file not found'; END IF;
 expected=CASE WHEN TG_TABLE_NAME='music_tracks' THEN 'audio/' ELSE CASE WHEN NEW.media_type IN ('image','photo') THEN 'image/' WHEN NEW.media_type='video' THEN 'video/' ELSE '' END END;
 IF expected<>'' AND COALESCE(obj.metadata->>'mimetype','') NOT LIKE expected||'%' THEN RAISE EXCEPTION 'File format mismatch'; END IF;
 max_size=CASE WHEN expected='image/' THEN 20971520 WHEN expected='audio/' AND COALESCE(obj.metadata->>'mimetype','') NOT IN ('audio/wav','audio/flac') THEN 52428800 ELSE 209715200 END;
 IF COALESCE((obj.metadata->>'size')::bigint,0)>max_size THEN RAISE EXCEPTION 'File too large'; END IF;
END IF;
 IF NEW.cover_path IS NOT NULL AND split_part(NEW.cover_path,'/',1)<>NEW.user_id::text THEN RAISE EXCEPTION 'Invalid cover owner'; END IF;
 IF TG_TABLE_NAME='talent_media' THEN IF NEW.subtitle_path IS NOT NULL AND split_part(NEW.subtitle_path,'/',1)<>NEW.user_id::text THEN RAISE EXCEPTION 'Invalid subtitle owner'; END IF; END IF;
 IF NEW.duration_seconds IS NOT NULL AND (NEW.duration_seconds<0 OR (TG_TABLE_NAME='music_tracks' AND NEW.duration_seconds>900)) THEN RAISE EXCEPTION 'Invalid media duration'; END IF;
 RETURN NEW; END $$;
CREATE FUNCTION public.media_interaction_counts(_id uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT CASE WHEN public.media_readable(_id) THEN jsonb_build_object('likes',(SELECT count(*) FROM public.media_likes WHERE media_id=_id),'comments',(SELECT count(*) FROM public.media_comments WHERE media_id=_id),'viewers',(SELECT count(*) FROM (SELECT user_id FROM public.media_watch_history WHERE media_id=_id AND position_seconds>=3 UNION SELECT user_id FROM public.short_engagements WHERE media_id=_id AND watch_seconds>=3) v)) ELSE NULL END $$;
GRANT EXECUTE ON FUNCTION public.media_interaction_counts(uuid) TO anon,authenticated;
ALTER POLICY "Own viewing history" ON public.media_watch_history USING((select auth.uid())=user_id) WITH CHECK((select auth.uid())=user_id AND public.media_readable(media_id));
ALTER POLICY "Super admin full access" ON public.media_watch_history USING((select public.is_super_admin())) WITH CHECK((select public.is_super_admin()));