-- SeoulGlow Phase 4. PREPARED ONLY; not executed by the agent.
-- SELECT/introspection only: no DDL/DML, migration repair, RPC calls, nextval,
-- seeds or Storage cleanup. Use the authorized SQL Editor/read-only inspection
-- connection for the correct project. Export results without credentials.
-- Run sections in order. If expected objects are absent, record the result and
-- stop the dependent sections; do not create/repair anything to make them pass.

-- A. Discover history and objects. An absent history row/table is evidence only.
select to_regclass('supabase_migrations.schema_migrations') as migration_history,
       to_regclass('public.products') as products,
       to_regclass('public.product_images') as product_images,
       to_regclass('storage.objects') as storage_objects,
       to_regclass('storage.buckets') as storage_buckets;
select column_name, data_type
from information_schema.columns
where table_schema = 'supabase_migrations' and table_name = 'schema_migrations'
order by ordinal_position;
-- Run these separately ONLY if discovery confirms the table/columns exist:
-- select version from supabase_migrations.schema_migrations order by version;
-- select version, statements from supabase_migrations.schema_migrations
-- where version = '20261119000100';
-- If a name column exists, include it separately. Never insert/update history.

-- B. Table ownership, RLS state, complete column types/defaults/identity.
select n.nspname as schema_name, c.relname, c.relkind,
       pg_get_userbyid(c.relowner) as owner,
       c.relrowsecurity, c.relforcerowsecurity, c.relacl
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where (n.nspname = 'public' and c.relname in ('products','product_images','profiles'))
   or (n.nspname = 'storage' and c.relname in ('objects','buckets'))
order by n.nspname, c.relname;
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
order by c.relname, a.attnum;
select conrelid::regclass as table_name, conname, contype, convalidated,
       pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid in ('public.products'::regclass,'public.product_images'::regclass)
   or confrelid in ('public.products'::regclass,'public.product_images'::regclass)
order by conrelid::regclass::text, conname;
select schemaname, tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public' and tablename in ('products','product_images')
order by tablename,indexname;

-- C. All relevant RPC/helper overloads, body, owner, invoker/definer, search_path,
-- installed marker, declared ACL and effective role execution privileges.
select p.oid::regprocedure as signature, pg_get_userbyid(p.proowner) as owner,
       p.prosecdef, p.provolatile, p.proconfig, p.proacl,
       obj_description(p.oid,'pg_proc') as installation_marker,
       pg_get_functiondef(p.oid) as definition
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('save_product_with_images','bump_product_image_version','is_admin')
order by p.proname,p.oid;
select p.oid::regprocedure as signature,
       case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end as grantee,
       a.privilege_type, a.is_grantable
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
cross join lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
where n.nspname = 'public'
  and p.proname in ('save_product_with_images','bump_product_image_version','is_admin')
order by p.oid::regprocedure::text,grantee;
select p.oid::regprocedure as signature, r.rolname,
       has_function_privilege(r.oid,p.oid,'EXECUTE') as effective_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
cross join pg_roles r
where n.nspname = 'public'
  and p.proname in ('save_product_with_images','bump_product_image_version','is_admin')
  and r.rolname in ('anon','authenticated')
order by p.oid::regprocedure::text,r.rolname;

-- D. Trigger definitions for both tables, including enabled state and function.
select t.tgrelid::regclass as table_name,t.tgname,t.tgenabled,
       t.tgfoid::regprocedure as function_signature,pg_get_triggerdef(t.oid) as definition
from pg_trigger t
where t.tgrelid in ('public.products'::regclass,'public.product_images'::regclass)
  and not t.tgisinternal
order by t.tgrelid::regclass::text,t.tgname;
select table_name,grantee,privilege_type,is_grantable
from information_schema.table_privileges
where table_schema = 'public' and table_name in ('products','product_images','profiles')
  and grantee in ('PUBLIC','anon','authenticated')
order by table_name,grantee,privilege_type;
select table_name,column_name,grantee,privilege_type
from information_schema.column_privileges
where table_schema = 'public' and table_name in ('products','product_images','profiles')
  and grantee in ('PUBLIC','anon','authenticated')
order by table_name,column_name,grantee,privilege_type;
select pg_get_serial_sequence('public.products','id') as product_sequence,
       pg_get_serial_sequence('public.product_images','id') as image_sequence;
select schemaname,sequencename,data_type,start_value,min_value,max_value,
       increment_by,last_value
from pg_sequences where schemaname = 'public'
order by sequencename;
-- last_value can be NULL when the inspecting role lacks visibility. Do not call
-- nextval/setval to inspect or repair identity state.

-- Effective grants include inherited/table-wide privileges, not only explicit
-- column grants. Profile role INSERT/UPDATE must remain denied to both roles.
select r.rolname, c.oid::regclass as table_name,
       has_table_privilege(r.oid,c.oid,'SELECT') as can_select,
       has_table_privilege(r.oid,c.oid,'INSERT') as can_insert,
       has_table_privilege(r.oid,c.oid,'UPDATE') as can_update,
       has_table_privilege(r.oid,c.oid,'DELETE') as can_delete
from pg_roles r cross join pg_class c
where r.rolname in ('anon','authenticated')
  and c.oid in ('public.products'::regclass,'public.product_images'::regclass,'public.profiles'::regclass)
order by c.oid::regclass::text,r.rolname;
select r.rolname,a.attrelid::regclass as table_name,a.attname,
       has_column_privilege(r.oid,a.attrelid,a.attnum,'SELECT') as can_select,
       has_column_privilege(r.oid,a.attrelid,a.attnum,'INSERT') as can_insert,
       has_column_privilege(r.oid,a.attrelid,a.attnum,'UPDATE') as can_update
from pg_roles r cross join pg_attribute a
where r.rolname in ('anon','authenticated') and not a.attisdropped and a.attnum > 0
  and ((a.attrelid = 'public.products'::regclass and a.attname in ('image_version','image_create_key'))
    or (a.attrelid = 'public.product_images'::regclass and a.attname = 'storage_path')
    or (a.attrelid = 'public.profiles'::regclass and a.attname = 'role'))
order by a.attrelid::regclass::text,a.attname,r.rolname;
select r.rolname,c.oid::regclass as sequence_name,
       has_sequence_privilege(r.oid,c.oid,'USAGE') as can_use,
       has_sequence_privilege(r.oid,c.oid,'SELECT') as can_select,
       has_sequence_privilege(r.oid,c.oid,'UPDATE') as can_update
from pg_roles r cross join pg_class c
where r.rolname in ('anon','authenticated') and c.relkind = 'S'
  and c.oid in (to_regclass(pg_get_serial_sequence('public.products','id')),
                to_regclass(pg_get_serial_sequence('public.product_images','id')))
order by c.oid::regclass::text,r.rolname;

-- E. ALL applicable policies, including unrelated permissive Storage policies
-- that could broaden access. Review definitions, not just expected policy names.
select schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check
from pg_policies
where (schemaname = 'public' and tablename in ('products','product_images','profiles'))
   or (schemaname = 'storage' and tablename = 'objects')
order by schemaname,tablename,policyname;
select id,name,public,file_size_limit,allowed_mime_types
from storage.buckets where id = 'product-images';

-- F. Product/image integrity. No customer/auth user rows are exported.
select status,count(*) as products from public.products group by status order by status;
select count(*) as product_count,max(id) as max_product_id,
       count(*) filter(where image_version is null or image_version < 0) as invalid_versions,
       count(*) filter(where price_satang < 0) as negative_prices
from public.products;
select count(*) as image_count,
       count(*) filter(where sort_order is null or sort_order not between 0 and 4) as invalid_positions
from public.product_images;
select product_id,sort_order,count(*) as duplicate_count
from public.product_images group by product_id,sort_order having count(*) > 1;
select product_id,count(*) as image_count,min(sort_order) as first_position,max(sort_order) as last_position
from public.product_images group by product_id
having count(*) > 5 or min(sort_order) <> 0 or max(sort_order) <> count(*) - 1;
select count(*) as orphan_image_rows
from public.product_images i left join public.products p on p.id = i.product_id
where p.id is null;
select storage_path,count(*) as duplicate_count
from public.product_images where storage_path is not null
group by storage_path having count(*) > 1;
select id,product_id,storage_path,url
from public.product_images
where storage_path is not null and
  (storage_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'
   or url is distinct from '/api/product-images/file/' || storage_path);
select count(*) as duplicated_creation_keys
from (select image_create_key from public.products where image_create_key is not null
      group by image_create_key having count(*) > 1) duplicates;
select p.id,p.status,p.image_version,i.id as image_id,i.sort_order,i.storage_path,i.url
from public.products p left join public.product_images i on i.product_id = p.id
where p.id = 108 order by i.sort_order,i.id;

-- G. Storage references and processed-size compatibility. Metadata sizes are
-- advisory; unknown sizes remain unknown. No deletion is inferred or executed.
select i.product_id,i.id as image_id,i.storage_path
from public.product_images i left join storage.objects o
  on o.bucket_id = 'product-images' and o.name = i.storage_path
where i.storage_path is not null and o.id is null;
select count(*) as stored_objects,
       count(*) filter(where not exists(
         select 1 from public.product_images i where i.storage_path = o.name
       )) as currently_unreferenced_objects
from storage.objects o where o.bucket_id = 'product-images';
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
order by reported_bytes desc nulls last,storage_path;
-- Objects currently unlinked can be in-flight/uncertain saves. A bucket's old
-- 5 MiB limit can coexist with the stricter 4 MiB application cap. Never delete,
-- re-encode, change a policy/bucket, or repair history during this inspection.
