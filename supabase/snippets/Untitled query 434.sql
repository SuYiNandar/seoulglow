SELECT
    n.nspname AS schema_name,
    c.relname AS table_name,
    t.tgname AS trigger_name,
    pg_get_triggerdef(t.oid) AS definition
FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE NOT t.tgisinternal
  AND (
      (n.nspname = 'auth' AND c.relname = 'users')
      OR
      (n.nspname = 'public' AND c.relname = 'profiles')
  )
ORDER BY schema_name, table_name, trigger_name;