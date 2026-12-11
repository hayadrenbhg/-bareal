-- Workout を Post から分離する。既存行は消さない。
-- post_id は空でもよく、投稿を消しても記録は残る。

ALTER TABLE public.workouts
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'completed',
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS total_exercises INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_sets INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_reps INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_volume NUMERIC NOT NULL DEFAULT 0;

ALTER TABLE public.workouts
  DROP CONSTRAINT IF EXISTS workouts_status_check;

ALTER TABLE public.workouts
  ADD CONSTRAINT workouts_status_check
  CHECK (status IN ('in_progress', 'completed'));

UPDATE public.workouts
SET
  started_at = COALESCE(started_at, trained_at),
  ended_at = COALESCE(ended_at, trained_at),
  status = 'completed'
WHERE started_at IS NULL OR status IS NULL;

ALTER TABLE public.workouts
  DROP CONSTRAINT IF EXISTS workouts_post_id_fkey;

ALTER TABLE public.workouts
  ALTER COLUMN post_id DROP NOT NULL;

ALTER TABLE public.workouts
  ADD CONSTRAINT workouts_post_id_fkey
  FOREIGN KEY (post_id) REFERENCES public.posts(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS workouts_one_in_progress
  ON public.workouts (user_id)
  WHERE status = 'in_progress';

CREATE TABLE IF NOT EXISTS public.workout_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_exercise_id UUID NOT NULL REFERENCES public.workout_exercises(id) ON DELETE CASCADE,
  set_number SMALLINT NOT NULL CHECK (set_number >= 1 AND set_number <= 30),
  weight_kg NUMERIC CHECK (weight_kg IS NULL OR (weight_kg >= 0 AND weight_kg <= 1500)),
  reps INTEGER CHECK (reps IS NULL OR (reps >= 0 AND reps <= 999)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT workout_sets_unique UNIQUE (workout_exercise_id, set_number)
);

CREATE INDEX IF NOT EXISTS idx_workout_sets_exercise
  ON public.workout_sets (workout_exercise_id, set_number);

-- 既存の「セット数・回数・重量が1行」の種目を、同じ内容のセット行へ広げる。
INSERT INTO public.workout_sets (workout_exercise_id, set_number, weight_kg, reps)
SELECT e.id, s.set_number, e.weight_kg, e.reps
FROM public.workout_exercises e
JOIN LATERAL generate_series(
  1,
  LEAST(GREATEST(COALESCE(e.sets, 1), 1), 30)
) AS s(set_number) ON TRUE
WHERE e.weight_kg IS NOT NULL OR e.reps IS NOT NULL OR COALESCE(e.sets, 0) > 0
ON CONFLICT DO NOTHING;

UPDATE public.workouts w
SET
  total_exercises = COALESCE(stats.exercises, 0),
  total_sets = COALESCE(stats.sets, 0),
  total_reps = COALESCE(stats.reps, 0),
  total_volume = COALESCE(stats.volume, 0)
FROM (
  SELECT
    e.workout_id,
    COUNT(DISTINCT e.id)::INTEGER AS exercises,
    COUNT(s.id)::INTEGER AS sets,
    COALESCE(SUM(s.reps), 0)::INTEGER AS reps,
    COALESCE(SUM(COALESCE(s.weight_kg, 0) * COALESCE(s.reps, 0)), 0) AS volume
  FROM public.workout_exercises e
  LEFT JOIN public.workout_sets s ON s.workout_exercise_id = e.id
  GROUP BY e.workout_id
) stats
WHERE stats.workout_id = w.id;

ALTER TABLE public.workout_sets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "workouts_select_own_or_friends" ON public.workouts;
CREATE POLICY "workouts_select_own_or_friends"
  ON public.workouts FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR (
      status = 'completed'
      AND public.are_friends(auth.uid(), user_id)
    )
  );

DROP POLICY IF EXISTS "workouts_insert_own" ON public.workouts;
CREATE POLICY "workouts_insert_own"
  ON public.workouts FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND (
      post_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.posts p
        WHERE p.id = post_id AND p.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "workouts_update_own" ON public.workouts;
CREATE POLICY "workouts_update_own"
  ON public.workouts FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND (
      post_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.posts p
        WHERE p.id = post_id AND p.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "workout_sets_select_visible" ON public.workout_sets;
CREATE POLICY "workout_sets_select_visible"
  ON public.workout_sets FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.workout_exercises e
      JOIN public.workouts w ON w.id = e.workout_id
      WHERE e.id = workout_exercise_id
        AND (
          w.user_id = auth.uid()
          OR (w.status = 'completed' AND public.are_friends(auth.uid(), w.user_id))
        )
    )
  );

DROP POLICY IF EXISTS "workout_sets_insert_own" ON public.workout_sets;
CREATE POLICY "workout_sets_insert_own"
  ON public.workout_sets FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.workout_exercises e
      JOIN public.workouts w ON w.id = e.workout_id
      WHERE e.id = workout_exercise_id AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "workout_sets_update_own" ON public.workout_sets;
CREATE POLICY "workout_sets_update_own"
  ON public.workout_sets FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.workout_exercises e
      JOIN public.workouts w ON w.id = e.workout_id
      WHERE e.id = workout_exercise_id AND w.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.workout_exercises e
      JOIN public.workouts w ON w.id = e.workout_id
      WHERE e.id = workout_exercise_id AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "workout_sets_delete_own" ON public.workout_sets;
CREATE POLICY "workout_sets_delete_own"
  ON public.workout_sets FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.workout_exercises e
      JOIN public.workouts w ON w.id = e.workout_id
      WHERE e.id = workout_exercise_id AND w.user_id = auth.uid()
    )
  );

CREATE OR REPLACE FUNCTION public.complete_workout(p_workout_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  me UUID := auth.uid();
  owner UUID;
  exercise_count INTEGER;
  set_count INTEGER;
  rep_count INTEGER;
  volume NUMERIC;
BEGIN
  IF me IS NULL THEN
    RAISE EXCEPTION 'unauthenticated';
  END IF;

  SELECT user_id INTO owner
  FROM public.workouts
  WHERE id = p_workout_id;

  IF owner IS NULL OR owner <> me THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT
    COUNT(DISTINCT e.id)::INTEGER,
    COUNT(s.id)::INTEGER,
    COALESCE(SUM(s.reps), 0)::INTEGER,
    COALESCE(SUM(COALESCE(s.weight_kg, 0) * COALESCE(s.reps, 0)), 0)
  INTO exercise_count, set_count, rep_count, volume
  FROM public.workout_exercises e
  LEFT JOIN public.workout_sets s ON s.workout_exercise_id = e.id
  WHERE e.workout_id = p_workout_id;

  IF exercise_count = 0 OR set_count = 0 THEN
    RAISE EXCEPTION 'workout_empty';
  END IF;

  UPDATE public.workouts
  SET
    status = 'completed',
    ended_at = now(),
    trained_at = now(),
    total_exercises = exercise_count,
    total_sets = set_count,
    total_reps = rep_count,
    total_volume = volume
  WHERE id = p_workout_id;

  RETURN jsonb_build_object(
    'total_exercises', exercise_count,
    'total_sets', set_count,
    'total_reps', rep_count,
    'total_volume', volume
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.complete_workout(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_workout_profile_stats(
  p_user_id UUID,
  p_week_start DATE DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  me UUID := auth.uid();
  week_start DATE;
  month_start TIMESTAMPTZ;
  month_count INTEGER;
  week_dates TEXT[];
  body_counts JSONB;
  goal INTEGER;
  streak INTEGER := 0;
  w DATE;
  cnt INTEGER;
BEGIN
  IF me IS NULL THEN
    RAISE EXCEPTION 'unauthenticated';
  END IF;

  IF p_user_id <> me AND NOT public.are_friends(me, p_user_id) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  IF p_week_start IS NULL THEN
    week_start := date_trunc('week', (now() AT TIME ZONE 'Asia/Tokyo'))::date;
  ELSE
    week_start := p_week_start;
  END IF;

  month_start := date_trunc('month', (now() AT TIME ZONE 'Asia/Tokyo')) AT TIME ZONE 'Asia/Tokyo';

  SELECT COUNT(*)::INTEGER INTO month_count
  FROM public.workouts
  WHERE user_id = p_user_id
    AND status = 'completed'
    AND trained_at >= month_start;

  SELECT COALESCE(array_agg(d ORDER BY d), '{}') INTO week_dates
  FROM (
    SELECT DISTINCT ((trained_at AT TIME ZONE 'Asia/Tokyo')::date)::TEXT AS d
    FROM public.workouts
    WHERE user_id = p_user_id
      AND status = 'completed'
      AND (trained_at AT TIME ZONE 'Asia/Tokyo')::date >= week_start
      AND (trained_at AT TIME ZONE 'Asia/Tokyo')::date < week_start + 7
  ) s;

  SELECT COALESCE(jsonb_object_agg(body_part, c), '{}'::jsonb)
  INTO body_counts
  FROM (
    SELECT bp.body_part, COUNT(*)::INTEGER AS c
    FROM public.workout_body_parts bp
    JOIN public.workouts w ON w.id = bp.workout_id
    WHERE w.user_id = p_user_id
      AND w.status = 'completed'
      AND (w.trained_at AT TIME ZONE 'Asia/Tokyo')::date >= week_start
      AND (w.trained_at AT TIME ZONE 'Asia/Tokyo')::date < week_start + 7
    GROUP BY bp.body_part
  ) t;

  SELECT weekly_workout_goal INTO goal
  FROM public.profiles
  WHERE id = p_user_id;

  IF goal IS NOT NULL AND goal > 0 THEN
    w := week_start;
    SELECT COUNT(*)::INTEGER INTO cnt
    FROM public.workouts
    WHERE user_id = p_user_id
      AND status = 'completed'
      AND (trained_at AT TIME ZONE 'Asia/Tokyo')::date >= w
      AND (trained_at AT TIME ZONE 'Asia/Tokyo')::date < w + 7;

    IF cnt < goal THEN
      w := w - 7;
    END IF;

    LOOP
      SELECT COUNT(*)::INTEGER INTO cnt
      FROM public.workouts
      WHERE user_id = p_user_id
        AND status = 'completed'
        AND (trained_at AT TIME ZONE 'Asia/Tokyo')::date >= w
        AND (trained_at AT TIME ZONE 'Asia/Tokyo')::date < w + 7;

      EXIT WHEN cnt < goal;
      streak := streak + 1;
      w := w - 7;
      EXIT WHEN streak >= 104;
    END LOOP;
  END IF;

  RETURN jsonb_build_object(
    'week_start', week_start,
    'week_dates', to_jsonb(week_dates),
    'month_count', month_count,
    'body_part_counts', body_counts,
    'weekly_goal', goal,
    'weekly_streak', streak
  );
END;
$$;
