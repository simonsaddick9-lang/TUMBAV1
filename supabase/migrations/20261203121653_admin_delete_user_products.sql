/*
# Allow admins to delete a user's listings in one action

1. Purpose
Adds a server-side admin operation for removing all product listings owned by
one selected user. This complements the existing single-listing delete button
and does not remove the user's account or profile.

2. New Function
### admin_delete_user_products(target_user_id uuid)
- Returns the number of listings removed.
- Deletes rows from `products` where `user_id` matches the selected account.
- Existing foreign-key cascade rules remove related reviews and featured-deal
  entries for those products.

3. Security
- The function runs as SECURITY DEFINER but checks `is_tumba_admin()` inside
  the function using the authenticated caller's session identity.
- The target user ID is only the object of the action; it never determines
  whether the caller is allowed to perform it.
- A fixed `search_path` prevents object shadowing.
- EXECUTE is revoked from PUBLIC and anon and granted only to authenticated.
- No table, RLS, or grant changes are needed.

4. Important Notes
1. This removes every listing belonging to the selected user and cannot be
   undone from the app.
2. It does not delete the account, profile, or uploaded files in storage.
3. Safe to re-run: the function is replaced and its grants are reset.
*/

CREATE OR REPLACE FUNCTION public.admin_delete_user_products(target_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  deleted_count integer;
BEGIN
  IF NOT public.is_tumba_admin() THEN
    RAISE EXCEPTION 'Only admins can delete user listings';
  END IF;

  IF target_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM auth.users WHERE id = target_user_id
  ) THEN
    RAISE EXCEPTION 'Account not found';
  END IF;

  DELETE FROM public.products
  WHERE user_id = target_user_id;

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.admin_delete_user_products(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_user_products(uuid) TO authenticated;
