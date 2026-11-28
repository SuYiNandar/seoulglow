-- OPTIONAL: run only if A01 reports the history table exists and you have SELECT access.
-- One SELECT; no history writes, schema changes, repair, or migration execution.
-- to_jsonb allows name/statements to be absent without referencing missing columns.
with history_rows as (
  select to_jsonb(h) as row_data
  from supabase_migrations.schema_migrations h
)
select jsonb_pretty(jsonb_build_object(
  'target_version', '20261119000100',
  'all_versions', coalesce((
    select jsonb_agg(row_data -> 'version' order by row_data ->> 'version')
    from history_rows
  ), '[]'::jsonb),
  'target_rows', coalesce((
    select jsonb_agg(jsonb_build_object(
      'version', row_data -> 'version',
      'name_column_present', row_data ? 'name',
      'name', row_data -> 'name',
      'statements_column_present', row_data ? 'statements',
      'statements', row_data -> 'statements'
    ) order by row_data ->> 'version')
    from history_rows where row_data ->> 'version' = '20261119000100'
  ), '[]'::jsonb),
  'interpretation', 'Missing history is evidence only; never reapply or repair automatically.'
)) as migration_history_json;
