/*
# Add support contact settings (email and phone)

1. Purpose
Adds two site-wide settings that hold the public support email address and
support phone number shown in the page footer, and lets admins update them
from the admin panel.

2. New Settings Rows (site_settings)
- `support_email` (text): the support email shown in the footer.
- `support_phone` (text): the support phone number shown in the footer.
Rows are seeded empty; the footer hides a contact until the admin fills it in.

3. Security
- The existing site_settings policies only allowed the two image keys. They
  are replaced with identical policies extended to also allow
  `support_email` and `support_phone`. Rules stay admin-only for writes and
  public for reads of these keys. No other policy, grant, or RLS changes.

4. Important Notes
1. Safe to re-run: seeding uses ON CONFLICT DO NOTHING; policies are dropped
   and recreated with IF EXISTS.
*/

INSERT INTO public.site_settings (key, value) VALUES
  ('support_email', ''),
  ('support_phone', '')
ON CONFLICT (key) DO NOTHING;

DROP POLICY IF EXISTS "admin_delete_site_settings" ON public.site_settings;
CREATE POLICY "admin_delete_site_settings"
  ON public.site_settings FOR DELETE
  TO authenticated
  USING (
    is_tumba_admin()
    AND (key = ANY (ARRAY['auth_image_url'::text, 'hero_image_url'::text, 'support_email'::text, 'support_phone'::text]))
  );

DROP POLICY IF EXISTS "admin_insert_site_settings" ON public.site_settings;
CREATE POLICY "admin_insert_site_settings"
  ON public.site_settings FOR INSERT
  TO authenticated
  WITH CHECK (
    is_tumba_admin()
    AND (key = ANY (ARRAY['auth_image_url'::text, 'hero_image_url'::text, 'support_email'::text, 'support_phone'::text]))
  );

DROP POLICY IF EXISTS "admin_update_site_settings" ON public.site_settings;
CREATE POLICY "admin_update_site_settings"
  ON public.site_settings FOR UPDATE
  TO authenticated
  USING (
    is_tumba_admin()
    AND (key = ANY (ARRAY['auth_image_url'::text, 'hero_image_url'::text, 'support_email'::text, 'support_phone'::text]))
  )
  WITH CHECK (
    is_tumba_admin()
    AND (key = ANY (ARRAY['auth_image_url'::text, 'hero_image_url'::text, 'support_email'::text, 'support_phone'::text]))
  );

DROP POLICY IF EXISTS "public_read_site_settings" ON public.site_settings;
CREATE POLICY "public_read_site_settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (key = ANY (ARRAY['auth_image_url'::text, 'hero_image_url'::text, 'support_email'::text, 'support_phone'::text]));
