CREATE OR REPLACE FUNCTION public.guard_media_privacy() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,storage AS $$ DECLARE meta jsonb; row_data jsonb:=to_jsonb(NEW); path text:=row_data->>'storage_path'; cover text:=row_data->>'cover_path'; subtitles text:=row_data->>'subtitle_path'; expected text; max_size bigint; BEGIN
 IF NEW.visibility<>'public' AND path IS NULL THEN RAISE EXCEPTION 'Private media requires protected storage'; END IF;
 IF path IS NOT NULL THEN
  IF split_part(path,'/',1)<>NEW.user_id::text THEN RAISE EXCEPTION 'Invalid media owner path';END IF;
  SELECT metadata INTO meta FROM storage.objects WHERE bucket_id='media-private' AND name=path;IF NOT FOUND THEN RAISE EXCEPTION 'Protected file not found';END IF;
  expected:=CASE WHEN TG_TABLE_NAME='music_tracks' THEN 'audio/' WHEN row_data->>'media_type' IN('image','photo') THEN 'image/' WHEN row_data->>'media_type'='video' THEN 'video/' ELSE '' END;
  IF expected<>'' AND COALESCE(meta->>'mimetype','') NOT LIKE expected||'%' THEN RAISE EXCEPTION 'File format mismatch';END IF;
  max_size:=CASE WHEN expected='image/' THEN 20971520 WHEN expected='audio/' AND COALESCE(meta->>'mimetype','') NOT IN('audio/wav','audio/flac') THEN 52428800 ELSE 209715200 END;
  IF COALESCE((meta->>'size')::bigint,0)>max_size THEN RAISE EXCEPTION 'File too large';END IF;
  IF TG_TABLE_NAME='music_tracks' THEN NEW.audio_url:='private://'||path;ELSE NEW.url:='private://'||path;END IF;
 END IF;
 IF cover IS NOT NULL THEN
  IF split_part(cover,'/',1)<>NEW.user_id::text THEN RAISE EXCEPTION 'Invalid cover owner';END IF;
  SELECT metadata INTO meta FROM storage.objects WHERE bucket_id='media-private' AND name=cover;IF NOT FOUND OR COALESCE(meta->>'mimetype','') NOT LIKE 'image/%' OR COALESCE((meta->>'size')::bigint,0)>20971520 THEN RAISE EXCEPTION 'Invalid cover file';END IF;
  NEW.cover_url:='private://'||cover;
 ELSIF NEW.visibility<>'public' AND NEW.cover_url IS NOT NULL THEN RAISE EXCEPTION 'Private cover requires protected storage';END IF;
 IF TG_TABLE_NAME='talent_media' THEN
  IF subtitles IS NOT NULL THEN
   IF split_part(subtitles,'/',1)<>NEW.user_id::text THEN RAISE EXCEPTION 'Invalid subtitle owner';END IF;
   SELECT metadata INTO meta FROM storage.objects WHERE bucket_id='media-private' AND name=subtitles;IF NOT FOUND OR COALESCE((meta->>'size')::bigint,0)>1048576 THEN RAISE EXCEPTION 'Invalid subtitle file';END IF;
   NEW.subtitle_url:='private://'||subtitles;
  ELSIF NEW.visibility<>'public' AND NEW.subtitle_url IS NOT NULL THEN RAISE EXCEPTION 'Private subtitles require protected storage';END IF;
 END IF;
 IF NEW.duration_seconds IS NOT NULL AND (NEW.duration_seconds<0 OR (TG_TABLE_NAME='music_tracks' AND NEW.duration_seconds>900)) THEN RAISE EXCEPTION 'Invalid media duration';END IF;
 RETURN NEW; END $$;
CREATE OR REPLACE FUNCTION public.media_interaction_counts(_id uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT CASE WHEN public.media_readable(_id) THEN jsonb_build_object('likes',(SELECT count(*) FROM public.media_likes WHERE media_id=_id),'comments',(SELECT count(*) FROM public.media_comments WHERE media_id=_id),'viewers',(SELECT count(*) FROM (SELECT user_id FROM public.media_watch_history WHERE media_id=_id AND position_seconds>=3 UNION SELECT user_id FROM public.short_engagements WHERE media_id=_id AND watch_seconds>=3) v)) ELSE NULL END $$;