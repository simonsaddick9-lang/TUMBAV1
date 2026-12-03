/*
# Add product reviews and trusted seller support

## Overview
Adds a reviews table so students can rate and comment on products.
This also enables the "trusted seller" badge (5+ sold items) by
providing data the frontend can query.

## New Tables

### reviews
- `id` (uuid, PK)
- `product_id` (uuid, FK → products, ON DELETE CASCADE)
- `user_id` (uuid, FK → auth.users, defaults to auth.uid(), ON DELETE CASCADE)
- `rating` (int, 1–5, not null)
- `comment` (text, defaults to '')
- `created_at` (timestamptz)

## Constraints
- UNIQUE (product_id, user_id) — one review per user per product.

## Security
- RLS enabled on `reviews`.
- All authenticated users can read all reviews.
- Users can insert/update/delete only their own reviews.
- Grants scoped to `authenticated`.

## Notes
1. `user_id` defaults to `auth.uid()` so client inserts work without passing it.
2. The trusted-seller badge is computed client-side by counting products
   with status = 'sold' for a given seller — no extra column needed.
*/

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  rating integer NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
  comment text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  UNIQUE (product_id, user_id)
);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON reviews TO authenticated;

DROP POLICY IF EXISTS "read_all_reviews" ON reviews;
CREATE POLICY "read_all_reviews"
  ON reviews FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_own_review" ON reviews;
CREATE POLICY "insert_own_review"
  ON reviews FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_review" ON reviews;
CREATE POLICY "update_own_review"
  ON reviews FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_review" ON reviews;
CREATE POLICY "delete_own_review"
  ON reviews FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON reviews(product_id);
