/*
# Allow public marketplace browsing

## Overview
Visitors can now browse TUMBA SHOP listings without creating an account.
Authentication remains required for actions that create or change user data.

## Modified Tables
- `products`: grants anonymous SELECT access and allows anonymous visitors to
  read all marketplace listings.
- `profiles`: grants anonymous SELECT access so seller names and phone numbers
  can be shown beside public listings.
- `reviews`: grants anonymous SELECT access so public product ratings and
  comments can be displayed.

## Security
- Only SELECT access is added for the `anon` role.
- INSERT, UPDATE, and DELETE permissions remain restricted to authenticated
  users and their existing ownership policies.
- No user-owned data can be changed by anonymous visitors.

## Important Notes
1. Browsing, search, categories, seller details, ratings, and product details
   are public marketplace information.
2. Selling items, editing or deleting listings, submitting reviews, and viewing
   personal listings still require sign-in in the application.
3. Existing rows and user data are preserved.
*/

GRANT SELECT ON public.products TO anon;
GRANT SELECT ON public.profiles TO anon;
GRANT SELECT ON public.reviews TO anon;

DROP POLICY IF EXISTS "read_all_products" ON public.products;
CREATE POLICY "read_all_products"
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "read_all_profiles" ON public.profiles;
CREATE POLICY "read_all_profiles"
  ON public.profiles FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "read_all_reviews" ON public.reviews;
CREATE POLICY "read_all_reviews"
  ON public.reviews FOR SELECT
  TO anon, authenticated
  USING (true);
