SELECT
    t.tablename AS table_name,
    c.relrowsecurity AS rls_enabled,
    (
        SELECT COUNT(*)
        FROM pg_policies p
        WHERE p.schemaname = 'public'
          AND p.tablename = t.tablename
    ) AS policy_count
FROM pg_tables t
JOIN pg_class c
    ON c.oid = format(
        '%I.%I',
        t.schemaname,
        t.tablename
    )::regclass
WHERE t.schemaname = 'public'
ORDER BY t.tablename;