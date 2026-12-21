-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- 018_lockdown_rpc_and_rls.sql
-- Critical security hardening:
--   1. Revoke EXECUTE on all public.rpc_* SECURITY DEFINER functions from
--      PUBLIC, anon, and authenticated so they can ONLY be invoked by the
--      trusted Vercel server API using service_role.
--   2. Revoke direct anon access to all PII/form/internal tables and revoke
--      direct client writes (INSERT/UPDATE/DELETE/TRUNCATE) from authenticated
--      on sensitive tables.
-- =============================================================================

-- 1. Lock down every overloaded public.rpc_* function to service_role only
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT
      n.nspname AS schema_name,
      p.proname AS func_name,
      pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname LIKE 'rpc\_%' ESCAPE '\'
  LOOP
    EXECUTE format(
      'REVOKE ALL ON FUNCTION %I.%I(%s) FROM PUBLIC, anon, authenticated;',
      r.schema_name, r.func_name, r.args
    );
    EXECUTE format(
      'GRANT EXECUTE ON FUNCTION %I.%I(%s) TO service_role;',
      r.schema_name, r.func_name, r.args
    );
  END LOOP;
END $$;

-- 2. Revoke direct anon access on all private/form/PII/audit tables
REVOKE ALL ON TABLE
  public.user_roles,
  public.registrations,
  public.applications,
  public.finance_transactions,
  public.sponsor_inquiries,
  public.contact_messages,
  public.activity_logs,
  public.premium_queue,
  public.shop_orders
FROM anon;

-- 3. Revoke direct client writes from authenticated on server-managed tables
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE
  public.user_roles,
  public.system_settings,
  public.announcements,
  public.recruitment_domains,
  public.registrations,
  public.applications,
  public.finance_transactions,
  public.sponsor_inquiries,
  public.contact_messages,
  public.activity_logs,
  public.premium_queue,
  public.shop_orders
FROM authenticated;

-- 4. Revoke direct anon writes on public catalog tables
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE
  public.system_settings,
  public.announcements,
  public.recruitment_domains,
  public.events
FROM anon;

-- 5. Remove overly broad client write policy on shop_orders (server uses service_role)
DROP POLICY IF EXISTS shop_orders_admin_all ON public.shop_orders;

-- 6. Ensure service_role retains full access across public schema
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- 7. Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
