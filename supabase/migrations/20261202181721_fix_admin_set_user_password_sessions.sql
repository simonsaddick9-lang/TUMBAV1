/*
# Fix admin password-reset function (correct session revocation)

1. Purpose
The previous migration's `admin_set_user_password` contained an invalid
placeholder statement inside the session-revocation step, which made the
function fail at runtime. This migration replaces it with correct logic.

2. Modified Functions
### admin_set_user_password(target_user_id uuid, new_password text)
- Same behavior and security gates as before (admin-only, 6-character minimum,
  primary admin protected, bcrypt hash in Supabase Auth's format).
- Session revocation now deletes the user's rows from `auth.sessions` and
  `auth.refresh_tokens` directly, so any device signed in with the old
  password is signed out and must use the new password.

### admin_delete_user(target_user_id uuid)
- Unchanged; recreated identically for completeness.

3. Security
- Unchanged: caller verified via `auth.uid()` + `is_tumba_admin()`, fixed
  search_path, EXECUTE revoked from PUBLIC/anon and granted to authenticated.

4. Important Notes
1. Safe to re-run: functions are replaced, not duplicated.
2. No table, policy, or grant changes.
*/

CREATE OR REPLACE FUNCTION public.admin_delete_user(target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  target_phone text;
BEGIN
  IF NOT public.is_tumba_admin() THEN
    RAISE EXCEPTION 'Only admins can delete accounts';
  END IF;

  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'You cannot delete your own account here';
  END IF;

  SELECT regexp_replace(phone, '[^0-9]', '', 'g') INTO target_phone
  FROM public.profiles WHERE id = target_user_id;

  IF target_phone = '0799881324' THEN
    RAISE EXCEPTION 'The primary admin account cannot be deleted';
  END IF;

  IF target_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM auth.users WHERE id = target_user_id
  ) THEN
    RAISE EXCEPTION 'Account not found';
  END IF;

  DELETE FROM auth.users WHERE id = target_user_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_set_user_password(target_user_id uuid, new_password text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  target_phone text;
BEGIN
  IF NOT public.is_tumba_admin() THEN
    RAISE EXCEPTION 'Only admins can change passwords';
  END IF;

  IF new_password IS NULL OR length(new_password) < 6 THEN
    RAISE EXCEPTION 'Password must be at least 6 characters';
  END IF;

  SELECT regexp_replace(phone, '[^0-9]', '', 'g') INTO target_phone
  FROM public.profiles WHERE id = target_user_id;

  IF target_phone = '0799881324' THEN
    RAISE EXCEPTION 'The primary admin password cannot be changed here';
  END IF;

  IF target_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM auth.users WHERE id = target_user_id
  ) THEN
    RAISE EXCEPTION 'Account not found';
  END IF;

  UPDATE auth.users
  SET encrypted_password = crypt(new_password, gen_salt('bf', 10))
  WHERE id = target_user_id;

  DELETE FROM auth.refresh_tokens WHERE user_id = target_user_id;
  DELETE FROM auth.sessions WHERE user_id = target_user_id;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.admin_delete_user(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_set_user_password(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_user(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_user_password(uuid, text) TO authenticated;
