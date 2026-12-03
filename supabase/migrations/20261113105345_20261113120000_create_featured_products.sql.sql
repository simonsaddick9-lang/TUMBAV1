/*
# Featured products (trending / discounted) slider on the home page

## Overview
1. Creates a `featured_products` table so the admin can mark existing product
   listings as "trending" or "discounted" and have them appear in a sliding
   carousel at the top of the home page.
2. Each featured entry references a product, carries a feature type, an optional
   badge label (e.g. "-20%" or "Hot"), a sort order, and an active flag.

## New Tables
### featured_products
- `id` (uuid, primary key)
- `product_id` (uuid, foreign key → products.id, ON DELETE CASCADE so featuring
  is automatically removed when the underlying product is deleted)
- `feature_type` (text, 'trending' or 'discounted'; defaults 'trending')
- `badge_label` (text, short label shown on the slide; defaults '')
- `sort_order` (int, lower numbers appear first; defaults 0)
- `is_active` (boolean, whether the slide is shown; defaults true)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)

## Security
### featured_products
- RLS enabled.
- Public visitors (anon + authenticated) can read active featured entries.
- Only the administrator (checked via `is_tumba_admin()`) can create, update,
  or delete featured entries.
- Grants: SELECT to anon, authenticated; INSERT/UPDATE/DELETE to authenticated
  (admin-gated by policy).

## Important Notes
1. The carousel is public — visible to anyone browsing, no sign-in needed.
2. When a product is deleted, its featured entry is automatically removed via
   the CASCADE foreign key, so the slider never shows a dangling reference.
3. The admin is the account whose profile phone is 0799881324, matching the
   existing `is_tumba_admin()` function.
4. Safe to re-run: policies are dropped before they are created.
*/

CREATE TABLE IF NOT EXISTS public.featured_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  feature_type text NOT NULL DEFAULT 'trending',
  badge_label text NOT NULL DEFAULT '',
  sort_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.featured_products ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.featured_products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.featured_products TO authenticated;

DROP POLICY IF EXISTS "public_read_featured_products" ON public.featured_products;
CREATE POLICY "public_read_featured_products"
  ON public.featured_products FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "admin_insert_featured_products" ON public.featured_products;
CREATE POLICY "admin_insert_featured_products"
  ON public.featured_products FOR INSERT
  TO authenticated
  WITH CHECK (public.is_tumba_admin());

DROP POLICY IF EXISTS "admin_update_featured_products" ON public.featured_products;
CREATE POLICY "admin_update_featured_products"
  ON public.featured_products FOR UPDATE
  TO authenticated
  USING (public.is_tumba_admin())
  WITH CHECK (public.is_tumba_admin());

DROP POLICY IF EXISTS "admin_delete_featured_products" ON public.featured_products;
CREATE POLICY "admin_delete_featured_products"
  ON public.featured_products FOR DELETE
  TO authenticated
  USING (public.is_tumba_admin());

CREATE INDEX IF NOT EXISTS idx_featured_products_active_sort
  ON public.featured_products(is_active, sort_order);
