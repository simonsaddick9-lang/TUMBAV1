/*
# Allow signed-in clients to check admin status

1. Purpose
The marketplace calls `is_tumba_admin()` after a user signs in to decide
whether to show admin tools. The function itself is protected and checks the
current session, but its EXECUTE permission was not granted to authenticated
users, causing a 401 error in the browser.

2. Security
- Grant EXECUTE on `is_tumba_admin()` only to authenticated users so signed-in
  clients can safely ask whether their own session is an admin session.
- Keep anon access revoked and leave the SECURITY DEFINER function's internal
  authorization logic unchanged.
- No table, row policy, or data changes.

3. Important Notes
1. The function returns only a boolean for the current caller.
2. Safe to re-run; the grants are idempotent.
*/

REVOKE EXECUTE ON FUNCTION public.is_tumba_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_tumba_admin() TO authenticated;
