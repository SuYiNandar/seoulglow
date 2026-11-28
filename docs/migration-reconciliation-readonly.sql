-- PREPARATION ONLY: not executed by this audit. Contains SELECT statements only.
-- Run with an authorized read-only SQL inspection session, never db push/repair.
-- First collect supabase/proposals/product-image-management.verify.sql results.
-- Do not share credentials, session cookies or exports of auth.users/profiles.

-- Stage 1: discover history before running the optional query at the end.
select to_regclass('supabase_migrations.schema_migrations') as history_table;
select column_name, data_type
from information_schema.columns
where table_schema = 'supabase_migrations'
  and table_name = 'schema_migrations'
order by ordinal_position;

-- Capture the installation marker and full definitions, not just function names.
select p.oid::regprocedure as signature,
       obj_description(p.oid, 'pg_proc') as installation_marker,
       pg_get_functiondef(p.oid) as definition,
       pg_get_userbyid(p.proowner) as owner,
       p.prosecdef, p.proconfig, p.proacl
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('save_product_with_images', 'bump_product_image_version', 'is_admin')
order by p.proname, p.oid;

-- Product-only evidence; no customer/user profile data.
select count(*) as products, max(id) as maximum_product_id
from public.products;
select p.id, p.status, p.image_version, p.price_satang,
       i.id as image_id, i.sort_order, i.storage_path, i.url
from public.products p
left join public.product_images i on i.product_id = p.id
where p.id = 108
order by i.sort_order, i.id;

-- Count possible unreferenced objects; do not infer that they are safe to delete.
-- An in-flight/uncertain save can legitimately have uploaded an unlinked object.
select count(*) as stored_objects,
       count(*) filter (where not exists (
         select 1 from public.product_images i where i.storage_path = o.name
       )) as currently_unreferenced_objects
from storage.objects o
where o.bucket_id = 'product-images';

-- Object sizes support the hosted image-response review without downloading files.
-- Metadata sizes are advisory, not proof of actual byte content or authorization.
select o.name as storage_path, o.metadata ->> 'size' as reported_bytes,
       exists (select 1 from public.product_images i where i.storage_path = o.name) as linked
from storage.objects o
where o.bucket_id = 'product-images'
order by o.name;

-- Broken links need investigation; no records are repaired by this query.
select i.product_id, i.id as image_id, i.storage_path
from public.product_images i
left join storage.objects o
  on o.bucket_id = 'product-images' and o.name = i.storage_path
where i.storage_path is not null and o.id is null
order by i.product_id, i.sort_order;

-- Stage 2 (run separately ONLY after Stage 1 confirms table/column existence):
-- select version from supabase_migrations.schema_migrations
-- where version = '20261119000100';
-- If the discovered history table has a statements column, inspect that entry's
-- statements in the SQL Editor as evidence; do not insert/update/delete history.
