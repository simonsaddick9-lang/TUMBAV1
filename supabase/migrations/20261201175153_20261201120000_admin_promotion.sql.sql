/*
# Admin promotion: let admins make other users admins

## Overview
1. Adds an `is_admin` flag to `profiles` so the administrator can promote other
   users to admin (and demote them), instead of admin rights being tied to a
   single hardcoded phone number.
2. Updates `is_tumba_admin()` to return true for the original primary admin
   (profile phone 0799881324) OR any profile with `is_admin = true`.
3. Adds a secure function `set_user_admin(target_user_id, make_admin)` that only
   current admins can call. It blocks removing the primary admin so the site can
   never be left without an owner-level admin.

## Modified Tables
### profiles
- `is_admin` (boolean, not null, default false) — marks a promoted administrator.

## New Functions
### set_user_admin(target_user_id uuid, make_admin boolean)
- SECURITY DEFINER, validated server-side.
- Callable only by authenticated users passing `is_tumba_admin()`.
- Refuses to demote the primary admin (phone 0799881324).
- EXECUTE revoked from PUBLIC and anon, granted to authenticated.

## Security
- Regular users still cannot write `is_admin` directly: the profiles table
  grants only UPDATE on (full_name, avatar_url) to authenticated, so the only
  path to change admin status is the admin-gated function above.
- Reading profiles was already public (needed to show seller names) and is
  unchanged.

## Important Notes
1. The primary admin (0799881324) is always an admin and cannot be demoted.
2. All existing admin policies (products, announcements, featured products,
   site settings) automatically include promoted admins because they all call
   `is_tumba_admin()`.
3. Safe to re-run: the column add is conditional and the functions are replaced.
*/

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_admin boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.is_tumba_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
SELECT EXISTS (
  SELECT 1
  FROM public.profiles
  WHERE profiles.id = auth.uid()
    AND (
      regexp_replace(profiles.phone, '[^0-9]', '', 'g') = '0799881324'
      OR profiles.is_admin = true
    )
);
$function$;

CREATE OR REPLACE FUNCTION public.set_user_admin(target_user_id uuid, make_admin boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_tumba_admin() THEN
    RAISE EXCEPTION 'Only admins can change admin status';
  END IF;

  IF make_admin = false THEN
    IF EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = target_user_id
        AND regexp_replace(phone, '[^0-9]', '', 'g') = '0799881324'
    ) THEN
      RAISE EXCEPTION 'The primary admin cannot be removed';
    END IF;
  END IF;

  UPDATE public.profiles SET is_admin = make_admin WHERE id = target_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.set_user_admin(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_user_admin(uuid, boolean) TO authenticated;
