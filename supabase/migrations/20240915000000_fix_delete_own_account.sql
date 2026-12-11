-- Be Reach: アカウント削除から storage.objects の直接 DELETE を外す
-- Migration: 20240915000000_fix_delete_own_account
--
-- Supabase は storage.objects の直接 DELETE を拒否する。
-- 画像はクライアントの Storage API で消し、ここでは auth.users だけ消す。
-- profiles 以下は ON DELETE CASCADE。

CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  me UUID := auth.uid();
BEGIN
  IF me IS NULL THEN
    RAISE EXCEPTION 'unauthenticated';
  END IF;

  DELETE FROM auth.users WHERE id = me;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;
