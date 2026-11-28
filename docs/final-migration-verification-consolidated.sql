-- SeoulGlow consolidated read-only verification. PREPARED; NOT REMOTELY EXECUTED.
-- One SELECT, one JSON result, all original 32 query results retained.
-- Empty query results are []; SQL NULL fields remain JSON null.
-- Requires the existing products/product_images/profiles and Storage schema.
-- If a missing object/column or permission error occurs, return that error;
-- do not create/repair anything. Export the complete result, not a truncated cell.
-- Built-in catalog inspection only; no application functions are executed.
select jsonb_pretty(jsonb_build_object(
  'format_version', 1,
  'inspection_context', jsonb_build_object(
    'database', current_database(),
    'current_role', current_user,
    'session_role', session_user,
    'snapshot_time', statement_timestamp(),
    'original_check_count', 32
  ),
  'expected_comparison_targets', $expected$
{
  "comparison_status": "PENDING: expected values are targets, not observed results or automatic PASS",
  "recovered_sql_sha256": "88ebdb6e551301599b808e2cf50965c1c7022447ed496c11c0ae5a76864f4394",
  "execution_history_identity": "not independently verified",
  "rpc_signature": "public.save_product_with_images(integer,integer,uuid,jsonb,jsonb)",
  "rpc_marker": "SeoulGlow reviewed image migration payload md5=5862056a3c616764950aae647b6ff26f",
  "columns": {
    "products.image_version": "integer NOT NULL DEFAULT 0; CHECK >= 0",
    "products.image_create_key": "uuid UNIQUE",
    "product_images.storage_path": "text UNIQUE; NULL or migration path-format regex",
    "product_images.sort_order": "CHECK between 0 and 4; review existing uniqueness/NOT NULL constraints"
  },
  "functions": {
    "rpc": "SECURITY INVOKER; empty search_path; authenticated EXECUTE true; anon/PUBLIC false; compare complete body",
    "trigger_function": "SECURITY INVOKER; empty search_path; PUBLIC/anon/authenticated direct EXECUTE false; update both parents on reassignment",
    "is_admin": "existing boolean/STABLE/SECURITY DEFINER; empty search_path; authenticated EXECUTE true; anon EXECUTE permitted by recovered preflight; inspect body and profile policies"
  },
  "trigger": "enabled AFTER INSERT OR UPDATE OR DELETE, FOR EACH ROW, on public.product_images; calls bump_product_image_version()",
  "rls": "enabled on public.products, public.product_images, public.profiles and storage.objects; compare all applicable policies including unexpected permissive policies",
  "effective_grants": {
    "profiles.role": "anon/authenticated INSERT and UPDATE false",
    "products": "authenticated SELECT image_version/image_create_key; INSERT image_create_key; UPDATE image_version",
    "product_images": "anon/authenticated SELECT storage_path; authenticated INSERT/UPDATE storage_path and table DELETE",
    "sequences": "authenticated USAGE on product and image ID sequences"
  },
  "bucket": {
    "id": "product-images",
    "public": false,
    "file_size_limit": 5242880,
    "allowed_mime_types": [
      "image/webp"
    ]
  },
  "storage_policies": [
    "Admins upload product images",
    "Admins read product images",
    "Admins delete unreferenced product images",
    "Public reads linked active product photos"
  ],
  "storage_policy_semantics": "admin own-prefix upload; admin read; admin deletion only when unreferenced; public read only linked active product; compare full definitions including storage.objects.name qualification and all other applicable policies",
  "zero_counters": [
    "F02.invalid_versions",
    "F02.negative_prices",
    "F03.invalid_positions",
    "F06.orphan_image_rows",
    "F09.duplicated_creation_keys"
  ],
  "normally_empty_results": [
    "F04_duplicate_positions",
    "F05_noncontiguous_or_excess_images",
    "F07_duplicate_storage_paths",
    "F08_invalid_paths_or_urls",
    "G01_missing_storage_objects"
  ],
  "size_inventory": {
    "application_processed_image_limit_bytes": 4194304,
    "unknown_sizes": "require assessment, not PASS",
    "above_limit": "preserve existing objects; assess hosted response compatibility",
    "unreferenced_objects": "not authorization to delete; can be in-flight uploads"
  },
  "historical_user_results": {
    "date": "2026-11-26 before product 108",
    "products": 14,
    "images": 7,
    "dry_run": "DRY RUN PASS",
    "rollback": "bucket/version/RPC absent",
    "precommit": "PRECOMMIT CHECKS PASS",
    "postcommit": "private bucket/version/RPC present; storage policy count 4"
  },
  "current_count_rule": "15 products observed in later read-only tests; no fixed historical count imposed; compare current evidence with approved baseline",
  "history_rule": "missing row after SQL Editor installation is evidence, never permission to replay/repair",
  "visibility_rule": "use an authorized metadata inspection role; empty or NULL under limited visibility is not proof of absence",
  "schema_comparison": "review complete current columns, constraints, indexes, functions, triggers, ACLs, effective grants and all RLS/Storage policies against recovered SQL plus existing schema; marker/counts alone cannot certify equivalence",
  "no_mutations": "no data/schema/grant/history changes, application RPC execution, nextval/setval or cleanup"
}
$expected$::jsonb,
  'checks', jsonb_build_object(
    'A01_object_discovery', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select to_regclass('supabase_migrations.schema_migrations') as migration_history,
               to_regclass('public.products') as products,
               to_regclass('public.product_images') as product_images,
               to_regclass('storage.objects') as storage_objects,
               to_regclass('storage.buckets') as storage_buckets
    ) as result_row),
    'A02_history_columns', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select column_name, data_type
        from information_schema.columns
        where table_schema = 'supabase_migrations' and table_name = 'schema_migrations'
        order by ordinal_position
    ) as result_row),
    'B01_table_security', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select n.nspname as schema_name, c.relname, c.relkind,
               pg_get_userbyid(c.relowner) as owner,
               c.relrowsecurity, c.relforcerowsecurity, c.relacl
        from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where (n.nspname = 'public' and c.relname in ('products','product_images','profiles'))
           or (n.nspname = 'storage' and c.relname in ('objects','buckets'))
        order by n.nspname, c.relname
    ) as result_row),
    'B02_columns', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select n.nspname as schema_name, c.relname as table_name, a.attnum,
               a.attname as column_name, format_type(a.atttypid,a.atttypmod) as sql_type,
               a.attnotnull, a.attidentity, a.attgenerated,
               pg_get_expr(d.adbin,d.adrelid) as default_expression
        from pg_attribute a
        join pg_class c on c.oid = a.attrelid
        join pg_namespace n on n.oid = c.relnamespace
        left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
        where n.nspname = 'public' and c.relname in ('products','product_images')
          and a.attnum > 0 and not a.attisdropped
        order by c.relname, a.attnum
    ) as result_row),
    'B03_constraints', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select conrelid::regclass as table_name, conname, contype, convalidated,
               pg_get_constraintdef(oid) as definition
        from pg_constraint
        where conrelid in ('public.products'::regclass,'public.product_images'::regclass)
           or confrelid in ('public.products'::regclass,'public.product_images'::regclass)
        order by conrelid::regclass::text, conname
    ) as result_row),
    'B04_indexes', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select schemaname, tablename, indexname, indexdef
        from pg_indexes
        where schemaname = 'public' and tablename in ('products','product_images')
        order by tablename,indexname
    ) as result_row),
    'C01_function_definitions', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select p.oid::regprocedure as signature, pg_get_userbyid(p.proowner) as owner,
               p.prosecdef, p.provolatile, p.proconfig, p.proacl,
               obj_description(p.oid,'pg_proc') as installation_marker,
               pg_get_functiondef(p.oid) as definition
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'
          and p.proname in ('save_product_with_images','bump_product_image_version','is_admin')
        order by p.proname,p.oid
    ) as result_row),
    'C02_function_acl', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select p.oid::regprocedure as signature,
               case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end as grantee,
               a.privilege_type, a.is_grantable
        from pg_proc p
        join pg_namespace n on n.oid = p.pronamespace
        cross join lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
        where n.nspname = 'public'
          and p.proname in ('save_product_with_images','bump_product_image_version','is_admin')
        order by p.oid::regprocedure::text,grantee
    ) as result_row),
    'C03_effective_function_execute', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select p.oid::regprocedure as signature, r.rolname,
               has_function_privilege(r.oid,p.oid,'EXECUTE') as effective_execute
        from pg_proc p
        join pg_namespace n on n.oid = p.pronamespace
        cross join pg_roles r
        where n.nspname = 'public'
          and p.proname in ('save_product_with_images','bump_product_image_version','is_admin')
          and r.rolname in ('anon','authenticated')
        order by p.oid::regprocedure::text,r.rolname
    ) as result_row),
    'D01_triggers', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select t.tgrelid::regclass as table_name,t.tgname,t.tgenabled,
               t.tgfoid::regprocedure as function_signature,pg_get_triggerdef(t.oid) as definition
        from pg_trigger t
        where t.tgrelid in ('public.products'::regclass,'public.product_images'::regclass)
          and not t.tgisinternal
        order by t.tgrelid::regclass::text,t.tgname
    ) as result_row),
    'D02_table_grants', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select table_name,grantee,privilege_type,is_grantable
        from information_schema.table_privileges
        where table_schema = 'public' and table_name in ('products','product_images','profiles')
          and grantee in ('PUBLIC','anon','authenticated')
        order by table_name,grantee,privilege_type
    ) as result_row),
    'D03_column_grants', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select table_name,column_name,grantee,privilege_type
        from information_schema.column_privileges
        where table_schema = 'public' and table_name in ('products','product_images','profiles')
          and grantee in ('PUBLIC','anon','authenticated')
        order by table_name,column_name,grantee,privilege_type
    ) as result_row),
    'D04_sequence_names', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select pg_get_serial_sequence('public.products','id') as product_sequence,
               pg_get_serial_sequence('public.product_images','id') as image_sequence
    ) as result_row),
    'D05_sequence_state', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select schemaname,sequencename,data_type,start_value,min_value,max_value,
               increment_by,last_value
        from pg_sequences where schemaname = 'public'
        order by sequencename
    ) as result_row),
    'D06_effective_table_privileges', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select r.rolname, c.oid::regclass as table_name,
               has_table_privilege(r.oid,c.oid,'SELECT') as can_select,
               has_table_privilege(r.oid,c.oid,'INSERT') as can_insert,
               has_table_privilege(r.oid,c.oid,'UPDATE') as can_update,
               has_table_privilege(r.oid,c.oid,'DELETE') as can_delete
        from pg_roles r cross join pg_class c
        where r.rolname in ('anon','authenticated')
          and c.oid in ('public.products'::regclass,'public.product_images'::regclass,'public.profiles'::regclass)
        order by c.oid::regclass::text,r.rolname
    ) as result_row),
    'D07_effective_column_privileges', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select r.rolname,a.attrelid::regclass as table_name,a.attname,
               has_column_privilege(r.oid,a.attrelid,a.attnum,'SELECT') as can_select,
               has_column_privilege(r.oid,a.attrelid,a.attnum,'INSERT') as can_insert,
               has_column_privilege(r.oid,a.attrelid,a.attnum,'UPDATE') as can_update
        from pg_roles r cross join pg_attribute a
        where r.rolname in ('anon','authenticated') and not a.attisdropped and a.attnum > 0
          and ((a.attrelid = 'public.products'::regclass and a.attname in ('image_version','image_create_key'))
            or (a.attrelid = 'public.product_images'::regclass and a.attname = 'storage_path')
            or (a.attrelid = 'public.profiles'::regclass and a.attname = 'role'))
        order by a.attrelid::regclass::text,a.attname,r.rolname
    ) as result_row),
    'D08_effective_sequence_privileges', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select r.rolname,c.oid::regclass as sequence_name,
               has_sequence_privilege(r.oid,c.oid,'USAGE') as can_use,
               has_sequence_privilege(r.oid,c.oid,'SELECT') as can_select,
               has_sequence_privilege(r.oid,c.oid,'UPDATE') as can_update
        from pg_roles r cross join pg_class c
        where r.rolname in ('anon','authenticated') and c.relkind = 'S'
          and c.oid in (to_regclass(pg_get_serial_sequence('public.products','id')),
                        to_regclass(pg_get_serial_sequence('public.product_images','id')))
        order by c.oid::regclass::text,r.rolname
    ) as result_row),
    'E01_all_policies', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check
        from pg_policies
        where (schemaname = 'public' and tablename in ('products','product_images','profiles'))
           or (schemaname = 'storage' and tablename = 'objects')
        order by schemaname,tablename,policyname
    ) as result_row),
    'E02_bucket', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select id,name,public,file_size_limit,allowed_mime_types
        from storage.buckets where id = 'product-images'
    ) as result_row),
    'F01_product_status_counts', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select status,count(*) as products from public.products group by status order by status
    ) as result_row),
    'F02_product_integrity', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select count(*) as product_count,max(id) as max_product_id,
               count(*) filter(where image_version is null or image_version < 0) as invalid_versions,
               count(*) filter(where price_satang < 0) as negative_prices
        from public.products
    ) as result_row),
    'F03_image_integrity', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select count(*) as image_count,
               count(*) filter(where sort_order is null or sort_order not between 0 and 4) as invalid_positions
        from public.product_images
    ) as result_row),
    'F04_duplicate_positions', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select product_id,sort_order,count(*) as duplicate_count
        from public.product_images group by product_id,sort_order having count(*) > 1
    ) as result_row),
    'F05_noncontiguous_or_excess_images', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select product_id,count(*) as image_count,min(sort_order) as first_position,max(sort_order) as last_position
        from public.product_images group by product_id
        having count(*) > 5 or min(sort_order) <> 0 or max(sort_order) <> count(*) - 1
    ) as result_row),
    'F06_orphan_image_rows', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select count(*) as orphan_image_rows
        from public.product_images i left join public.products p on p.id = i.product_id
        where p.id is null
    ) as result_row),
    'F07_duplicate_storage_paths', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select storage_path,count(*) as duplicate_count
        from public.product_images where storage_path is not null
        group by storage_path having count(*) > 1
    ) as result_row),
    'F08_invalid_paths_or_urls', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select id,product_id,storage_path,url
        from public.product_images
        where storage_path is not null and
          (storage_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'
           or url is distinct from '/api/product-images/file/' || storage_path)
    ) as result_row),
    'F09_duplicate_creation_keys', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select count(*) as duplicated_creation_keys
        from (select image_create_key from public.products where image_create_key is not null
              group by image_create_key having count(*) > 1) duplicates
    ) as result_row),
    'F10_product_108_snapshot', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select p.id,p.status,p.image_version,i.id as image_id,i.sort_order,i.storage_path,i.url
        from public.products p left join public.product_images i on i.product_id = p.id
        where p.id = 108 order by i.sort_order,i.id
    ) as result_row),
    'G01_missing_storage_objects', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select i.product_id,i.id as image_id,i.storage_path
        from public.product_images i left join storage.objects o
          on o.bucket_id = 'product-images' and o.name = i.storage_path
        where i.storage_path is not null and o.id is null
    ) as result_row),
    'G02_storage_reference_counts', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        select count(*) as stored_objects,
               count(*) filter(where not exists(
                 select 1 from public.product_images i where i.storage_path = o.name
               )) as currently_unreferenced_objects
        from storage.objects o where o.bucket_id = 'product-images'
    ) as result_row),
    'G03_oversize_or_unknown_objects', (select coalesce(jsonb_agg(to_jsonb(result_row)), '[]'::jsonb) from (
        with inventory as (
          select o.name as storage_path,
                 case when o.metadata ->> 'size' ~ '^[0-9]{1,20}$'
                      then (o.metadata ->> 'size')::numeric end as reported_bytes,
                 exists(select 1 from public.product_images i where i.storage_path = o.name) as linked
          from storage.objects o where o.bucket_id = 'product-images'
        )
        select storage_path,reported_bytes,linked,
               case when reported_bytes is null then 'unknown size'
                    else 'above 4 MiB application output limit' end as review_reason
        from inventory where reported_bytes > 4194304 or reported_bytes is null
        order by reported_bytes desc nulls last,storage_path
    ) as result_row)
  )
)) as verification_json;
