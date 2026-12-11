-- Be Reach: ブロックの実効化 + プロフィール機密列の非公開化
-- Migration: 20240914000000_block_visibility_and_profile_privacy
--
-- 適用順: この SQL は、公開列だけを読むクライアント更新のあとで実行する。
-- 先に実行すると select('*') が権限エラーになり、古いアプリが壊れる。

-- ============================================================
-- ブロック判定（双方向）。RLS をバイパスして両側の行を見る。
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_blocked(user_a UUID, user_b UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.blocks
    WHERE (blocker_id = user_a AND blocked_id = user_b)
       OR (blocker_id = user_b AND blocked_id = user_a)
  );
$$;

REVOKE ALL ON FUNCTION public.is_blocked(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_blocked(UUID, UUID) TO authenticated;

-- ============================================================
-- 本人だけが機密列を含むプロフィールを読む
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_own_profile()
RETURNS SETOF public.profiles
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT *
  FROM public.profiles
  WHERE id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.get_own_profile() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_own_profile() TO authenticated;

-- ============================================================
-- profiles: ブロックした相手は見せない
-- ============================================================
DROP POLICY IF EXISTS "profiles_select_all" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_visible" ON public.profiles;

CREATE POLICY "profiles_select_visible"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR NOT public.is_blocked(auth.uid(), id)
  );

-- 列権限。本人も含め authenticated は機密列を SELECT できない。
-- 本人の読み取りは get_own_profile() のみ。UPDATE は従来の RLS のまま。
REVOKE SELECT (
  birth_date,
  gender,
  height_cm,
  weight_kg,
  training_experience,
  favorite_exercises,
  training_weekdays,
  training_time_of_day,
  gym_id,
  onboarding_completed
) ON public.profiles FROM PUBLIC, anon, authenticated;

-- ============================================================
-- posts / workouts: ブロック相手の記録を見せない
-- ============================================================
DROP POLICY IF EXISTS "posts_select_own_or_friends" ON public.posts;
CREATE POLICY "posts_select_own_or_friends"
  ON public.posts
  FOR SELECT
  TO authenticated
  USING (
    NOT public.is_blocked(auth.uid(), user_id)
    AND (
      auth.uid() = user_id
      OR public.are_friends(auth.uid(), user_id)
    )
  );

DROP POLICY IF EXISTS "workouts_select_own_or_friends" ON public.workouts;
CREATE POLICY "workouts_select_own_or_friends"
  ON public.workouts
  FOR SELECT
  TO authenticated
  USING (
    NOT public.is_blocked(auth.uid(), user_id)
    AND (
      auth.uid() = user_id
      OR public.are_friends(auth.uid(), user_id)
    )
  );

-- ============================================================
-- 友達申請: ブロック中は INSERT 不可
-- ============================================================
DROP POLICY IF EXISTS "friendships_insert_as_requester" ON public.friendships;
CREATE POLICY "friendships_insert_as_requester"
  ON public.friendships
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = requester_id
    AND status = 'pending'
    AND NOT public.is_blocked(auth.uid(), addressee_id)
  );

-- ============================================================
-- 通知のなりすまし INSERT を禁止。
-- 友達申請・リアクション・コメント通知は SECURITY DEFINER トリガーなので継続する。
-- ============================================================
DROP POLICY IF EXISTS "notifications_insert_authenticated" ON public.notifications;
DROP POLICY IF EXISTS "notifications_insert_own_actor" ON public.notifications;
CREATE POLICY "notifications_insert_own_actor"
  ON public.notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = actor_id);

NOTIFY pgrst, 'reload schema';
