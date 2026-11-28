-- SeoulGlow Phase 2B authentication-profile link, authorization helpers, and RLS.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(coalesce(new.email, ''));
  v_display_name text;
begin
  if v_email = '' then
    return new;
  end if;

  v_display_name := left(
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
      split_part(v_email, '@', 1),
      'Customer'
    ),
    80
  );

  insert into public.profiles (id, email, display_name)
  values (new.id, v_email, v_display_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_user_email_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is not null and lower(new.email) <> lower(coalesce(old.email, '')) then
    update public.profiles
    set email = lower(new.email), updated_at = now()
    where id = new.id;
  end if;

  return new;
end;
$$;

revoke all on function public.handle_user_email_updated() from public;

create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute function public.handle_user_email_updated();

insert into public.profiles (id, email, display_name)
select
  u.id,
  lower(u.email),
  left(
    coalesce(
      nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''),
      split_part(lower(u.email), '@', 1),
      'Customer'
    ),
    80
  )
from auth.users u
where u.email is not null
on conflict do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create or replace function public.set_review_author()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_display_name text;
begin
  if v_user_id is not null then
    select display_name
    into v_display_name
    from public.profiles
    where id = v_user_id;

    if v_display_name is null then
      raise exception 'A profile is required before creating a review.';
    end if;

    new.user_id := v_user_id;
    new.author_name := v_display_name;
    new.is_hidden := false;
  end if;

  return new;
end;
$$;

revoke all on function public.set_review_author() from public;

create trigger set_review_author_before_insert
  before insert on public.reviews
  for each row execute function public.set_review_author();

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reviews enable row level security;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.products from anon, authenticated;
revoke all on table public.product_images from anon, authenticated;
revoke all on table public.carts from anon, authenticated;
revoke all on table public.cart_items from anon, authenticated;
revoke all on table public.wishlist_items from anon, authenticated;
revoke all on table public.orders from anon, authenticated;
revoke all on table public.order_items from anon, authenticated;
revoke all on table public.reviews from anon, authenticated;

grant select on table public.profiles to authenticated;
grant update (display_name, updated_at) on table public.profiles to authenticated;

grant select on table public.products to anon, authenticated;
grant insert (name, card_name, brand, category, description, price_satang, status, featured_rank)
  on table public.products to authenticated;
grant update (name, card_name, brand, category, description, price_satang, status, featured_rank, updated_at)
  on table public.products to authenticated;

grant select on table public.product_images to anon, authenticated;
grant insert (product_id, url, alt_text, sort_order) on table public.product_images to authenticated;
grant update (product_id, url, alt_text, sort_order) on table public.product_images to authenticated;
grant delete on table public.product_images to authenticated;

grant select, delete on table public.carts to authenticated;
grant insert (user_id) on table public.carts to authenticated;
grant update (updated_at) on table public.carts to authenticated;

grant select, delete on table public.cart_items to authenticated;
grant insert (cart_id, product_id, quantity) on table public.cart_items to authenticated;
grant update (quantity, updated_at) on table public.cart_items to authenticated;

grant select, delete on table public.wishlist_items to authenticated;
grant insert (user_id, product_id) on table public.wishlist_items to authenticated;

grant select on table public.orders to authenticated;
grant select on table public.order_items to authenticated;

grant select on table public.reviews to anon, authenticated;
grant insert (product_id, rating, comment) on table public.reviews to authenticated;
grant update (rating, comment, updated_at) on table public.reviews to authenticated;
grant delete on table public.reviews to authenticated;

grant usage on all sequences in schema public to authenticated;

create policy "Profiles are readable by their owner"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy "Admins can read all profiles"
  on public.profiles for select
  to authenticated
  using ((select public.is_admin()));

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Active products are publicly readable"
  on public.products for select
  to anon, authenticated
  using (status = 'active');

create policy "Admins can read all products"
  on public.products for select
  to authenticated
  using ((select public.is_admin()));

create policy "Admins can create products"
  on public.products for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update products"
  on public.products for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Images of active products are publicly readable"
  on public.product_images for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.products p
      where p.id = product_id
        and p.status = 'active'
    )
  );

create policy "Admins can read all product images"
  on public.product_images for select
  to authenticated
  using ((select public.is_admin()));

create policy "Admins can create product images"
  on public.product_images for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update product images"
  on public.product_images for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete product images"
  on public.product_images for delete
  to authenticated
  using ((select public.is_admin()));

create policy "Users can read their own cart"
  on public.carts for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can create their own cart"
  on public.carts for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can update their own cart"
  on public.carts for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their own cart"
  on public.carts for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can read their own cart items"
  on public.cart_items for select
  to authenticated
  using (
    exists (
      select 1
      from public.carts c
      where c.id = cart_id
        and c.user_id = (select auth.uid())
    )
  );

create policy "Users can add active products to their own cart"
  on public.cart_items for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.carts c
      where c.id = cart_id
        and c.user_id = (select auth.uid())
    )
    and exists (
      select 1
      from public.products p
      where p.id = product_id
        and p.status = 'active'
    )
  );

create policy "Users can update active items in their own cart"
  on public.cart_items for update
  to authenticated
  using (
    exists (
      select 1
      from public.carts c
      where c.id = cart_id
        and c.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.carts c
      where c.id = cart_id
        and c.user_id = (select auth.uid())
    )
    and exists (
      select 1
      from public.products p
      where p.id = product_id
        and p.status = 'active'
    )
  );

create policy "Users can delete items from their own cart"
  on public.cart_items for delete
  to authenticated
  using (
    exists (
      select 1
      from public.carts c
      where c.id = cart_id
        and c.user_id = (select auth.uid())
    )
  );

create policy "Users can read their own wishlist"
  on public.wishlist_items for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can add active products to their own wishlist"
  on public.wishlist_items for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.products p
      where p.id = product_id
        and p.status = 'active'
    )
  );

create policy "Users can delete items from their own wishlist"
  on public.wishlist_items for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can read their own orders"
  on public.orders for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Admins can read all orders"
  on public.orders for select
  to authenticated
  using ((select public.is_admin()));

create policy "Users can read their own order items"
  on public.order_items for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_id
        and o.user_id = (select auth.uid())
    )
  );

create policy "Admins can read all order items"
  on public.order_items for select
  to authenticated
  using ((select public.is_admin()));

create policy "Visible reviews are publicly readable"
  on public.reviews for select
  to anon, authenticated
  using (is_hidden = false);

create policy "Users can read their own reviews"
  on public.reviews for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Admins can read all reviews"
  on public.reviews for select
  to authenticated
  using ((select public.is_admin()));

create policy "Users can review active products"
  on public.reviews for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and is_hidden = false
    and exists (
      select 1
      from public.products p
      where p.id = product_id
        and p.status = 'active'
    )
  );

create policy "Users can update their own reviews"
  on public.reviews for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their own reviews"
  on public.reviews for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Admins can delete reviews"
  on public.reviews for delete
  to authenticated
  using ((select public.is_admin()));
