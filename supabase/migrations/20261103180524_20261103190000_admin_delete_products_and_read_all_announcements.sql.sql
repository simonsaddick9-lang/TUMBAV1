/*
# Let the admin delete any product and read all announcements

## Overview
1. The administrator can now delete any product listing, not only their own.
2. The administrator can read every announcement, including inactive ones, so
   they can reactivate or remove them from the announcement manager.

## Security
### products
- New policy `admin_delete_products` (DELETE, authenticated) allowed only when
  `is_tumba_admin()` is true. Existing owner-only delete policy is unchanged.
- No grant changes needed; DELETE is already granted to authenticated.

### announcements
- New policy `admin_read_all_announcements` (SELECT, authenticated) allowed only
  when `is_tumba_admin()` is true. Public visitors still see active rows only.

## Important Notes
1. Policies are permissive, so the owner and admin policies combine: a user can
   delete a product if they own it or if they are the administrator.
2. Safe to re-run: policies are dropped before they are created.
*/

DROP POLICY IF EXISTS "admin_delete_products" ON public.products;
CREATE POLICY "admin_delete_products"
  ON public.products FOR DELETE
  TO authenticated
  USING (public.is_tumba_admin());

DROP POLICY IF EXISTS "admin_read_all_announcements" ON public.announcements;
CREATE POLICY "admin_read_all_announcements"
  ON public.announcements FOR SELECT
  TO authenticated
  USING (public.is_tumba_admin());
