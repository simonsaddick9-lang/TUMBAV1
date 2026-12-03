/*
# Seller product image uploads and preferred contact method

## Overview
1. Creates a public `product-images` storage bucket so sellers can upload photos
   of their products when listing (instead of pasting an image URL).
2. Adds product columns for extra photos and the seller's preferred contact
   method so buyers know how to reach them.

## New Storage
### product-images bucket
- Public bucket: anyone can view uploaded product photos.
- JPEG, PNG, and WebP only, max 5 MB per file.
- Files live under `<user id>/...` folders, and each seller can only upload,
  update, or delete files inside their own folder (checked server-side with
  auth.uid() against the first path segment).

## Modified Tables
### products
- `image_urls` (jsonb, not null, default '[]') — a list of extra photo URLs for
  the listing. The first URL is the main photo; existing rows get [].
- `preferred_contact` (text, not null, default 'phone' ) — the seller's preferred
  contact type: 'phone', 'whatsapp', 'instagram', 'tiktok', or 'other-link'.
- `contact_value` (text, nullable) — the phone number or profile link to use
  with the preferred contact method.

## Security
- RLS policies on storage.objects for the product-images bucket: public read,
  authenticated insert/update/delete scoped to the uploader's own folder
  (auth.uid() must equal the first path segment).
- New product columns inherit the existing owner-scoped products policies and
  table grants already in place; no new grants needed.

## Important Notes
1. `image_url` (the original single photo column) is kept and continues to hold
   the main photo so nothing breaks; extra photos live in `image_urls`.
2. Preferred contact defaults to 'phone', matching the existing behavior of
   showing the seller's profile phone number.
3. Safe to re-run: conditional column add, bucket upsert, drop-then-create
   policies.
*/

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS image_urls jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS preferred_contact text NOT NULL DEFAULT 'phone';

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS contact_value text;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "public_read_product_images" ON storage.objects;
CREATE POLICY "public_read_product_images"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "seller_insert_own_product_images" ON storage.objects;
CREATE POLICY "seller_insert_own_product_images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "seller_update_own_product_images" ON storage.objects;
CREATE POLICY "seller_update_own_product_images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'product-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "seller_delete_own_product_images" ON storage.objects;
CREATE POLICY "seller_delete_own_product_images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE INDEX IF NOT EXISTS idx_products_preferred_contact
  ON public.products(preferred_contact);
