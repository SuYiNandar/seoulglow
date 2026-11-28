-- Run in the Supabase SQL editor to verify the connected project's installed schema.
-- Read-only: no data, grants, policies or migration history are modified.
select status, count(*) from public.products group by status order by status;
select id, status, price_satang from public.products order by id;
select c.relname, c.relrowsecurity
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in
  ('profiles','products','product_images','carts','cart_items','wishlist_items','orders','order_items','reviews');
select schemaname, tablename, policyname, roles, cmd, qual, with_check
from pg_policies where schemaname = 'public' or (schemaname = 'storage' and tablename = 'objects')
order by schemaname, tablename, policyname;
select p.proname, p.prosecdef, p.proconfig, pg_get_functiondef(p.oid)
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname in ('save_product_with_images','bump_product_image_version','is_admin');
select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'product-images';
select column_name, data_type from information_schema.columns
where table_schema = 'public' and table_name = 'products' and column_name in ('image_version','image_create_key');
select column_name, data_type from information_schema.columns
where table_schema = 'public' and table_name = 'product_images' and column_name = 'storage_path';
select table_name, column_name, privilege_type, grantee
from information_schema.column_privileges where table_schema = 'public'
  and grantee in ('anon','authenticated') and table_name in ('profiles','products','product_images')
order by table_name, column_name, grantee;
select has_function_privilege('anon', to_regprocedure('public.save_product_with_images(integer,integer,uuid,jsonb,jsonb)'), 'execute') as anon_rpc_execute,
  has_function_privilege('authenticated', to_regprocedure('public.save_product_with_images(integer,integer,uuid,jsonb,jsonb)'), 'execute') as authenticated_rpc_execute;
