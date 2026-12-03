/*
# TUMBA SHOP — Campus Marketplace Schema

## Overview
Creates a campus marketplace where students sign up, list used items for sale
(stoves, gas cookers, clothes, shoes, mattresses, electronics, books, etc.),
browse listings by category, and contact sellers.

## New Tables

### profiles
- `id` (uuid, PK, matches auth.users id)
- `full_name` (text, student's display name)
- `phone` (text, contact number for buyers to reach seller)
- `campus` (text, which campus/location the student is on)
- `avatar_url` (text, optional profile photo URL)
- `created_at` (timestamptz)

### products
- `id` (uuid, PK)
- `user_id` (uuid, FK → auth.users, defaults to auth.uid())
- `title` (text, listing title)
- `description` (text, item details)
- `price` (numeric, asking price in local currency)
- `category` (text, one of: kitchen, clothing, shoes, furniture, electronics, books, other)
- `condition` (text, one of: new, like-new, good, fair)
- `image_url` (text, optional product photo URL)
- `status` (text, one of: available, sold; defaults to available)
- `created_at` (timestamptz)

## Security
- RLS enabled on both tables.
- `profiles`: each authenticated user can read all profiles (to see sellers),
  but only update their own. Inserts allowed for own profile only.
- `products`: all authenticated users can read all listings (it's a marketplace).
  Users can only insert/update/delete their own listings.
- Grants scoped to `authenticated` only (app requires sign-in).

## Notes
1. App has a sign-in screen, so all policies target `authenticated`.
2. `products.user_id` defaults to `auth.uid()` so inserts from the client succeed
   even when the frontend doesn't send user_id explicitly.
3. No `anon` policies — the app requires authentication to browse and sell.
*/

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  phone text DEFAULT '',
  campus text DEFAULT '',
  avatar_url text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;

DROP POLICY IF EXISTS "read_all_profiles" ON profiles;
CREATE POLICY "read_all_profiles"
  ON profiles FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile"
  ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile"
  ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  price numeric(10,2) NOT NULL DEFAULT 0,
  category text NOT NULL DEFAULT 'other',
  condition text NOT NULL DEFAULT 'good',
  image_url text DEFAULT '',
  status text NOT NULL DEFAULT 'available',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON products TO authenticated;

DROP POLICY IF EXISTS "read_all_products" ON products;
CREATE POLICY "read_all_products"
  ON products FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_own_products" ON products;
CREATE POLICY "insert_own_products"
  ON products FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_products" ON products;
CREATE POLICY "update_own_products"
  ON products FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_products" ON products;
CREATE POLICY "delete_own_products"
  ON products FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Index for browsing by category
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_user_id ON products(user_id);
