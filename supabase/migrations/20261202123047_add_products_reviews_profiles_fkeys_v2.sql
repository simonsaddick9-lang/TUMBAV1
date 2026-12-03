/*
# Link products and reviews to profiles (distinct constraint names)

1. Purpose
Follow-up to the previous attempt: constraints named `products_user_id_fkey`
and `reviews_user_id_fkey` already existed, pointing `user_id` at the
`auth.users` table. The guard in the previous migration saw those names and
skipped, so the app's relationship queries (which need `user_id` to also
reference `public.profiles`) still failed and the marketplace showed no
listings. This migration adds the profile references under new, non-colliding
names.

2. Modified Tables
- `products`: add foreign key `products_user_profile_fkey` from `user_id` to
  `profiles(id)` (ON DELETE CASCADE). Existing data is unchanged.
- `reviews`: add foreign key `reviews_user_profile_fkey` from `user_id` to
  `profiles(id)` (ON DELETE CASCADE). Existing data is unchanged.

3. Security
- No policy, grant, or RLS changes. Both FK columns already have verified
  matching profile rows, so the new constraints cannot fail on existing data.

4. Notes
- Multiple foreign keys on the same column are allowed; the original
  `auth.users` references remain in place.
- Idempotent via an existence check on the new constraint names.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_user_profile_fkey' AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_user_profile_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'reviews_user_profile_fkey' AND conrelid = 'public.reviews'::regclass
  ) THEN
    ALTER TABLE public.reviews
      ADD CONSTRAINT reviews_user_profile_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
END $$;
