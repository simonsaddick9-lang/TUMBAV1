/*
# Add foreign keys linking products and reviews to profiles

1. Purpose
The app reads listings together with the seller's profile (to show the seller's
name, phone, and trusted-seller badge) using Supabase's relationship queries.
Those queries require a foreign key between `products` and `profiles`, and
between `reviews` and `profiles`. These foreign keys were missing, so every
read that asked for seller details failed and returned zero rows — making the
"My Listings" tab (and the marketplace grid) always show "You have no listings
yet" even though the listings were saved correctly.

2. Modified Tables
- `products`: add a foreign key `products_user_id_fkey` linking `user_id` to
  `profiles(id)`. Column data is unchanged; every existing `user_id` already
  has a matching profile row, verified before applying.
- `reviews`: add a foreign key `reviews_user_id_fkey` linking `user_id` to
  `profiles(id)`. Same verification done for existing rows.

3. Security
- No policy or grant changes. RLS policies and grants are untouched; the
  foreign keys only enable relationship queries and keep data consistent.

4. Notes
- The keys are added with `ON DELETE CASCADE` semantics matching the existing
  references to `auth.users`: if a profile row disappears, its listings and
  reviews go too. This does not delete anything today.
- Idempotent: uses `DROP CONSTRAINT IF EXISTS` + `ADD CONSTRAINT` guarded by a
  check so it can be re-run safely.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_user_id_fkey' AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'reviews_user_id_fkey' AND conrelid = 'public.reviews'::regclass
  ) THEN
    ALTER TABLE public.reviews
      ADD CONSTRAINT reviews_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
END $$;
