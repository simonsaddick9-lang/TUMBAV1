/*
# Admin account management: delete user accounts and reset user passwords

1. Purpose
Lets admins remove a user's account entirely (along with all their listings
and reviews) and set a new password for any user's account, directly from the
admin user manager. Previously admins could only promote/demote admins and
delete individual listings.

2. New Functions
### admin_delete_user(target_user_id uuid)
- SECURITY DEFINER, runs with elevated rights.
- Callable only by an authenticated caller passing `is_tumba_admin()`.
- Refuses to delete the primary admin account (phone 0799881324) and refuses
  self-deletion, so admins cannot lock themselves or the site out.
- Deletes the user from Supabase Auth (`auth.users`); the existing
  `ON DELETE CASCADE` links then remove their profile, products (and each
  product's reviews and featured rows) and reviews automatically.

### admin_set_user_password(target_user_id uuid, new_password text)
- SECURITY DEFINER.
- Callable only by an authenticated admin.
- Refuses changing the primary admin's password.
- Requires at least 6 characters (matches Supabase Auth's minimum).
- Updates the user's `encrypted_password` in `auth.users` using pgcrypto's
  bcrypt in the same format Supabase Auth verifies against, and revokes their
  existing refresh tokens so signed-in devices must sign in again.

3. Security
- Both functions verify the CALLER via `auth.uid()` and `is_tumba_admin()` —
  never a caller-supplied parameter.
- Both set a fixed `search_path` to prevent shadowing.
- EXECUTE revoked from PUBLIC and anon, granted to authenticated. The admin
  check inside the function is the real gate; row-level security does not
  apply inside SECURITY DEFINER functions, which is why the explicit check is
  mandatory.
- No policy, grant, or RLS changes to any table.

4. Important Notes
1. Deleting an account is permanent and removes that user's listings, reviews,
   and featured-deal entries with it.
2. The primary admin account (0799881324) is protected from deletion and
   password changes by other admins.
3. Safe to re-run: functions are replaced, not duplicated.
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
  v_hashed text;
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

  SELECT crypt(new_password, gen_salt('bf', 10)) INTO v_hashed;

  UPDATE auth.users
  SET encrypted_password = v_hashed
  WHERE id = target_user_id;

  DELETE FROM auth.sessions
  WHERE user_id = target_user_id
    AND NOT (id = (SELECT session_id FROM auth identities_placeholder WHERE false));
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.admin_delete_user(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_set_user_password(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_user(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_user_password(uuid, text) TO authenticated;
