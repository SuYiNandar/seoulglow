-- PROPOSAL ONLY. Not in migrations/: never picked up by db push.
-- NEEDS CHANGES / BLOCKED: local review corrections are not yet PostgreSQL-executed.
-- Pending SQL-editor inspection of RLS, is_admin definition/ACL and ALL Storage policies.
-- Approval must cover the complete payload below. No auth/profile changes.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';
select pg_advisory_xact_lock(350, 20261119);

-- Preconditions are deliberately conservative. Do not weaken them to force a run.
do $preflight$
declare t regclass; helper oid := to_regprocedure('public.is_admin()');
begin
  foreach t in array array['public.profiles'::regclass, 'public.products'::regclass,
    'public.product_images'::regclass, 'storage.objects'::regclass] loop
    if not (select relrowsecurity from pg_class where oid = t) then
      raise exception 'RLS must already be enabled on %', t;
    end if;
  end loop;
  if helper is null then raise exception 'Missing is_admin()'; end if;
  if not exists (select 1 from pg_proc where oid = helper and prosecdef
    and provolatile = 's' and prorettype = 'boolean'::regtype
    and proconfig @> array['search_path=""']) then
    raise exception 'Unexpected is_admin security/type/search_path configuration';
  end if;
  if not has_function_privilege('authenticated', helper, 'EXECUTE')
    or has_function_privilege('anon', helper, 'EXECUTE') then
    raise exception 'Unexpected is_admin effective privileges';
  end if;
  if exists (select 1 from public.product_images where sort_order is null or sort_order not between 0 and 4) then
    raise exception 'Existing image positions are incompatible; no records changed';
  end if;
end;
$preflight$;

-- A successful installation records the exact payload in a COMMENT on its RPC.
-- An exact retry is a no-op. This is retry idempotency, not automatic drift repair.
-- Before any retry, run the verification queries and review definition drift.
do $install$
declare
  payload text := $payload$
-- Additive migration. Existing local image URLs and product IDs are preserved.
-- Apply deliberately after reviewing; no cloud changes are made by the app.
alter table public.products add column image_version integer not null default 0 check (image_version >= 0);
alter table public.products add column image_create_key uuid unique;
alter table public.product_images add column storage_path text;
alter table public.product_images add constraint product_images_storage_path_unique unique (storage_path);
alter table public.product_images add constraint product_images_storage_path_valid check (
  storage_path is null or storage_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'
);
-- Five distinct positions enforce the five-image limit, including direct API writes.
alter table public.product_images add constraint product_images_five_positions check (sort_order between 0 and 4);
grant insert (image_create_key) on public.products to authenticated;
grant update (image_version) on public.products to authenticated;
grant insert (storage_path) on public.product_images to authenticated;
grant update (storage_path) on public.product_images to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', false, 5242880, array['image/webp'])
on conflict (id) do nothing;

create policy "Admins upload product images" on storage.objects for insert to authenticated
with check (bucket_id = 'product-images' and (select public.is_admin())
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'
  and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Admins read product images" on storage.objects for select to authenticated
using (bucket_id = 'product-images' and (select public.is_admin()));
create policy "Admins delete unreferenced product images" on storage.objects for delete to authenticated
using (bucket_id = 'product-images' and (select public.is_admin())
  and not exists (select 1 from public.product_images i where i.storage_path = name));
create policy "Public reads linked active product photos" on storage.objects for select to anon, authenticated
using (bucket_id = 'product-images' and exists (
  select 1 from public.product_images i join public.products p on p.id = i.product_id
  where i.storage_path = name and p.status = 'active'
));

-- Direct admin metadata changes also invalidate stale editors.
create function public.bump_product_image_version() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  update public.products set image_version = image_version + 1, updated_at = now()
  where id = case when TG_OP = 'DELETE' then OLD.product_id else NEW.product_id end;
  if TG_OP = 'UPDATE' and OLD.product_id is distinct from NEW.product_id then
    update public.products set image_version = image_version + 1, updated_at = now()
    where id = OLD.product_id;
  end if;
  return null;
end;
$$;
revoke all on function public.bump_product_image_version() from public, anon, authenticated;
create trigger product_image_version_changed after insert or update or delete on public.product_images
for each row execute function public.bump_product_image_version();

-- Product fields and the entire ordered image list commit together. Invoker
-- permissions retain RLS; this is NOT a service-role/definer bypass.
create function public.save_product_with_images(
  p_id integer, p_expected_version integer, p_create_key uuid,
  p_fields jsonb, p_images jsonb
) returns integer language plpgsql security invoker set search_path = '' as $$
declare
  target_id integer;
  current_version integer;
  current_status text;
  entry jsonb;
  position integer := 0;
  retained_ids bigint[] := '{}';
  urls text[] := '{}';
  paths text[] := '{}';
  image_url text;
  image_path text;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'Administrator access required' using errcode = '42501'; end if;
  if jsonb_typeof(p_images) is distinct from 'array' then raise exception 'Invalid image list' using errcode = '22023'; end if;
  if jsonb_array_length(p_images) > 5 then raise exception 'Invalid image list' using errcode = '22023'; end if;
  if jsonb_typeof(p_fields) is distinct from 'object' or (p_fields->>'status') is null
    or p_fields->>'status' not in ('active','draft') then
    raise exception 'Invalid product fields' using errcode = '22023';
  end if;
  if p_id is null then
    if p_create_key is null then raise exception 'Missing create key' using errcode = '22023'; end if;
    -- Serializes retried create requests, without reserving or reusing product IDs.
    perform pg_advisory_xact_lock(hashtextextended(p_create_key::text, 0));
    select id into target_id from public.products where image_create_key = p_create_key;
    if found then return target_id; end if;
    insert into public.products (name, card_name, brand, category, description, price_satang, status, image_create_key)
    values (p_fields->>'name', nullif(p_fields->>'cardName',''), p_fields->>'brand', p_fields->>'category',
      p_fields->>'description', (p_fields->>'priceSatang')::bigint, p_fields->>'status', p_create_key)
    returning id into target_id;
  else
    target_id := p_id;
    select image_version, status into current_version, current_status from public.products where id = target_id for update;
    if not found then raise exception 'Product not found' using errcode = 'P0002'; end if;
    if current_status = 'retired' then raise exception 'Retired product cannot be edited' using errcode = '22023'; end if;
    if p_expected_version is distinct from current_version then raise exception 'Product changed; reload before saving' using errcode = '40001'; end if;
    update public.products set name = p_fields->>'name', card_name = nullif(p_fields->>'cardName',''), brand = p_fields->>'brand',
      category = p_fields->>'category', description = p_fields->>'description', price_satang = (p_fields->>'priceSatang')::bigint,
      status = p_fields->>'status', updated_at = now(), image_version = image_version + 1 where id = target_id;
  end if;
  if p_fields->>'status' not in ('active','draft') then raise exception 'Invalid status' using errcode = '22023'; end if;
  for entry in select value from jsonb_array_elements(p_images) loop
    image_url := null; image_path := null;
    if entry ? 'id' then
      if (entry->>'id')::bigint = any(retained_ids) then raise exception 'Duplicate image' using errcode = '22023'; end if;
      select url, storage_path into image_url, image_path from public.product_images
        where id = (entry->>'id')::bigint and product_id = target_id;
      if not found then raise exception 'Image does not belong to product' using errcode = '22023'; end if;
      retained_ids := array_append(retained_ids, (entry->>'id')::bigint);
    else
      image_path := entry->>'path';
      if image_path is null or image_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'
        or split_part(image_path,'/',1) <> auth.uid()::text
        or image_path = any(paths)
        or exists(select 1 from public.product_images where storage_path = image_path)
        or not exists(select 1 from storage.objects where bucket_id = 'product-images' and name = image_path)
      then raise exception 'Invalid uploaded image' using errcode = '22023'; end if;
      image_url := '/api/product-images/file/' || image_path;
    end if;
    urls := array_append(urls, image_url);
    paths := array_append(paths, image_path);
  end loop;
  -- Replacing rows is transactional: no public request sees a partially saved list.
  delete from public.product_images where product_id = target_id;
  for position in 1..coalesce(array_length(urls,1),0) loop
    insert into public.product_images(product_id,url,alt_text,sort_order,storage_path)
    values(target_id, urls[position], p_fields->>'name', position-1, paths[position]);
  end loop;
  return target_id;
end;
$$;
revoke all on function public.save_product_with_images(integer,integer,uuid,jsonb,jsonb) from public, anon;
grant execute on function public.save_product_with_images(integer,integer,uuid,jsonb,jsonb) to authenticated;

$payload$;
  rpc oid := to_regprocedure('public.save_product_with_images(integer,integer,uuid,jsonb,jsonb)');
  marker text;
begin
  marker := 'SeoulGlow reviewed image migration payload md5=' || md5(payload);
  if rpc is not null and obj_description(rpc, 'pg_proc') = marker then
    raise notice 'Exact proposal already installed; no changes made. Verify schema drift separately.';
    return;
  end if;
  if rpc is not null
    or to_regprocedure('public.bump_product_image_version()') is not null
    or exists (select 1 from pg_attribute where not attisdropped and (
      (attrelid = 'public.products'::regclass and attname in ('image_version','image_create_key'))
      or (attrelid = 'public.product_images'::regclass and attname = 'storage_path')))
    or exists (select 1 from pg_trigger where tgrelid = 'public.product_images'::regclass
      and tgname = 'product_image_version_changed')
    or exists (select 1 from storage.buckets where id = 'product-images') then
    raise exception 'Unexpected partial installation; inspect rather than overwrite';
  end if;
  -- Conservative draft gate: unknown Storage policies require specific review.
  -- If any exist, finalize a reviewed allowlist after seeing their full definitions.
  if exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects') then
    raise exception 'Existing Storage policies require review; no changes made';
  end if;
  execute payload;
  execute format('comment on function public.save_product_with_images(integer,integer,uuid,jsonb,jsonb) is %L', marker);
end;
$install$;
commit;
