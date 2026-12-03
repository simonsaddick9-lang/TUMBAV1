/*
# Add secure TUMBA SHOP admin image settings

## Overview
Adds a small settings table and an administrator check so the account using
phone number `0799881324` can update the public sign-up and home-page images.
The image files are stored in a public Supabase Storage bucket so visitors can
see them before signing in.

## New Tables

### site_settings
- `key` (text, primary key; either `auth_image_url` or `hero_image_url`)
- `value` (text, the public image URL)
- `updated_at` (timestamptz, last change time)

## New Functions
- `is_tumba_admin()` securely checks the signed-in user's profile phone number.
  It is used by database and storage policies; the browser is not trusted for
  this authorization decision.

## Storage
- Creates the public `site-images` bucket.
- Limits uploads to 5 MB and common image MIME types.
- Anyone may read images; only the administrator may upload, replace, or delete.

## Security
- Enables RLS on `site_settings`.
- Public visitors may read only the two seeded image settings.
- Only the administrator may insert, update, or delete settings.
- Narrows profile update privileges so users cannot change their phone number
  and grant themselves administrator access.

## Important Notes
1. The administrator must first create an account using phone number `0799881324`.
2. Existing profile phone values are preserved; no user data is deleted.
3. The frontend falls back to the current built-in images if a setting is unavailable.
*/

CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;

CREATE OR REPLACE FUNCTION public.is_tumba_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND regexp_replace(profiles.phone, '[^0-9]', '', 'g') = '0799881324'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_tumba_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_tumba_admin() TO authenticated;

DROP POLICY IF EXISTS "public_read_site_settings" ON public.site_settings;
CREATE POLICY "public_read_site_settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (key IN ('auth_image_url', 'hero_image_url'));

DROP POLICY IF EXISTS "admin_insert_site_settings" ON public.site_settings;
CREATE POLICY "admin_insert_site_settings"
  ON public.site_settings FOR INSERT
  TO authenticated
  WITH CHECK (public.is_tumba_admin() AND key IN ('auth_image_url', 'hero_image_url'));

DROP POLICY IF EXISTS "admin_update_site_settings" ON public.site_settings;
CREATE POLICY "admin_update_site_settings"
  ON public.site_settings FOR UPDATE
  TO authenticated
  USING (public.is_tumba_admin() AND key IN ('auth_image_url', 'hero_image_url'))
  WITH CHECK (public.is_tumba_admin() AND key IN ('auth_image_url', 'hero_image_url'));

DROP POLICY IF EXISTS "admin_delete_site_settings" ON public.site_settings;
CREATE POLICY "admin_delete_site_settings"
  ON public.site_settings FOR DELETE
  TO authenticated
  USING (public.is_tumba_admin() AND key IN ('auth_image_url', 'hero_image_url'));

INSERT INTO public.site_settings (key, value)
VALUES
  ('auth_image_url', 'https://images.pexels.com/photos/7972324/pexels-photo-7972324.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'),
  ('hero_image_url', 'https://images.pexels.com/photos/7972324/pexels-photo-7972324.jpeg?auto=compress&cs=tinysrgb&h=650&w=940')
ON CONFLICT (key) DO NOTHING;

REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (full_name, avatar_url) ON public.profiles TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'site-images',
  'site-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "public_read_site_images" ON storage.objects;
CREATE POLICY "public_read_site_images"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'site-images');

DROP POLICY IF EXISTS "admin_insert_site_images" ON storage.objects;
CREATE POLICY "admin_insert_site_images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'site-images' AND public.is_tumba_admin());

DROP POLICY IF EXISTS "admin_update_site_images" ON storage.objects;
CREATE POLICY "admin_update_site_images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'site-images' AND public.is_tumba_admin())
  WITH CHECK (bucket_id = 'site-images' AND public.is_tumba_admin());

DROP POLICY IF EXISTS "admin_delete_site_images" ON storage.objects;
CREATE POLICY "admin_delete_site_images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'site-images' AND public.is_tumba_admin());
