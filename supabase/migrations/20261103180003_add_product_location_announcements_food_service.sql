/*
# Add product location, announcements, and Food & Service category

## Overview
1. Adds a `location` column to `products` so sellers can note where the item is.
2. Creates an `announcements` table so the admin can post site-wide
   notification banners visible to all visitors (signed-in or not).
3. No new product category values are constrained at the DB level (the
   products.category column is a free-text field), so "Food & Service" is
   added purely in the frontend category list.

## Modified Tables
### products
- `location` (text, nullable) — a free-text description of where the item is
  located (e.g. "Gikondo, Kigali" or "Campus B, Block 3").

## New Tables
### announcements
- `id` (uuid, primary key)
- `title` (text, short headline of the announcement)
- `body` (text, the full message)
- `is_active` (boolean, whether the banner is currently shown; defaults true)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)

## Security
### products
- Grants `anon` SELECT on the new `location` column implicitly (table-level
  SELECT already granted to anon in a prior migration). No additional grant
  needed — column additions inherit existing table privileges.
- Existing INSERT/UPDATE policies remain owner-scoped; the new column is
  writable by the owner under the existing `products` grants.

### announcements
- RLS enabled.
- Public visitors (anon + authenticated) can read active announcements.
- Only the administrator (checked via `is_tumba_admin()`) can create, update,
  or delete announcements.
- Grants: SELECT to anon, authenticated; INSERT/UPDATE/DELETE to authenticated
  (admin-gated by policy).

## Important Notes
1. Existing product rows get a NULL location; the frontend treats NULL/empty
   as "location not specified."
2. The admin is the account whose profile phone is 0799881324, matching the
   existing `is_tumba_admin()` function.
3. Announcements are public — visible to anyone browsing, no sign-in needed.
*/

-- 1. Add location column to products
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS location text;

-- 2. Create announcements table
CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.announcements TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.announcements TO authenticated;

DROP POLICY IF EXISTS "public_read_announcements" ON public.announcements;
CREATE POLICY "public_read_announcements"
  ON public.announcements FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "admin_insert_announcements" ON public.announcements;
CREATE POLICY "admin_insert_announcements"
  ON public.announcements FOR INSERT
  TO authenticated
  WITH CHECK (public.is_tumba_admin());

DROP POLICY IF EXISTS "admin_update_announcements" ON public.announcements;
CREATE POLICY "admin_update_announcements"
  ON public.announcements FOR UPDATE
  TO authenticated
  USING (public.is_tumba_admin())
  WITH CHECK (public.is_tumba_admin());

DROP POLICY IF EXISTS "admin_delete_announcements" ON public.announcements;
CREATE POLICY "admin_delete_announcements"
  ON public.announcements FOR DELETE
  TO authenticated
  USING (public.is_tumba_admin());

CREATE INDEX IF NOT EXISTS idx_announcements_active ON public.announcements(is_active, created_at DESC);
