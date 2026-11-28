-- READ ONLY. Run before approval and again after any approved installation.
select n.nspname, c.relname, c.relrowsecurity, c.relforcerowsecurity
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where (n.nspname='public' and c.relname in ('profiles','products','product_images'))
   or (n.nspname='storage' and c.relname='objects');

select p.oid::regprocedure, pg_get_userbyid(p.proowner) as owner,
       p.prosecdef, p.provolatile, p.proconfig, p.proacl,
       pg_get_functiondef(p.oid) as definition
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public'
  and p.proname in ('is_admin','save_product_with_images','bump_product_image_version');

select p.oid::regprocedure, a.grantee, a.privilege_type, a.is_grantable
from pg_proc p cross join lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
where p.oid=to_regprocedure('public.is_admin()');
-- grantee 0 means PUBLIC. Check effective role membership as well.
select r.rolname, has_function_privilege(r.oid,to_regprocedure('public.is_admin()'),'EXECUTE') as can_execute
from pg_roles r where r.rolname in ('anon','authenticated');

select schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check
from pg_policies where (schemaname='storage' and tablename='objects')
 or (schemaname='public' and tablename in ('profiles','products','product_images'))
order by schemaname,tablename,policyname;

select id,public,file_size_limit,allowed_mime_types
from storage.buckets where id='product-images';
select table_name,column_name,data_type,is_nullable,column_default
from information_schema.columns where table_schema='public' and
 ((table_name='products' and column_name in ('image_version','image_create_key'))
 or (table_name='product_images' and column_name='storage_path'));
select conrelid::regclass,conname,convalidated,pg_get_constraintdef(oid)
from pg_constraint where conrelid in ('public.products'::regclass,'public.product_images'::regclass)
 or confrelid='public.product_images'::regclass;
select tgname,tgenabled,pg_get_triggerdef(oid) from pg_trigger
where tgrelid='public.product_images'::regclass and not tgisinternal;
select count(*) as image_count, count(*) filter(where sort_order not between 0 and 4 or sort_order is null) as invalid_positions
from public.product_images;
select id,status,price_satang from public.products order by id;
select pg_get_serial_sequence('public.products','id');
select schemaname,sequencename,last_value,increment_by from pg_sequences where schemaname='public';
select table_name,column_name,grantee,privilege_type from information_schema.column_privileges
where table_schema='public' and table_name in ('products','product_images') and grantee in ('anon','authenticated');
select grantee,object_name,privilege_type from information_schema.usage_privileges
where object_schema='public' and object_type='SEQUENCE';
select has_function_privilege('anon',to_regprocedure('public.save_product_with_images(integer,integer,uuid,jsonb,jsonb)'),'EXECUTE') as anon_rpc,
 has_function_privilege('authenticated',to_regprocedure('public.save_product_with_images(integer,integer,uuid,jsonb,jsonb)'),'EXECUTE') as authenticated_rpc;

-- Additional preflight: duplicate slots, orphans, inbound references and identity state.
select product_id, sort_order, count(*) from public.product_images
 group by product_id, sort_order having count(*) > 1;
select count(*) as orphan_images from public.product_images i
 left join public.products p on p.id=i.product_id where p.id is null;
select count(*) as product_count, max(id) as maximum_id from public.products;
select conrelid::regclass as referencing_table, conname, pg_get_constraintdef(oid)
 from pg_constraint where contype='f' and confrelid='public.product_images'::regclass;
select n.nspname, c.relname, pg_get_userbyid(c.relowner) as owner
 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where (n.nspname='public' and c.relname in ('profiles','products','product_images'))
 or (n.nspname='storage' and c.relname in ('objects','buckets'));
-- Discover migration history before querying it. Run the following SELECT only
-- if this returns a table; do not create or repair history during inspection.
select to_regclass('supabase_migrations.schema_migrations') as migration_history;
-- select version from supabase_migrations.schema_migrations where version='20261119000100';
