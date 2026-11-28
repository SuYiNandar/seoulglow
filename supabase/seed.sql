-- SeoulGlow Phase 2B seed data.
-- Safe to re-run: existing rows are preserved, never overwritten or deleted.
-- Active IDs 101-107 and retired IDs 1-7 are permanent identities and must never be reused.

-- BEGIN seed_products
insert into public.products (
  id,
  name,
  brand,
  card_name,
  category,
  description,
  price_satang,
  status,
  featured_rank
)
values
  (101, 'Heartleaf 77 Soothing Toner, 250ml', 'ANUA', null, 'Skincare', 'A facial toner with heartleaf extract for lightweight hydration after cleansing.', 59000, 'active', 1),
  (102, 'Madagascar Centella Ampoule, 100ml', 'SKIN1004', null, 'Skincare', 'A lightweight facial ampoule with Centella asiatica extract for a simple hydrating routine.', 69000, 'active', null),
  (103, 'DIVE-IN Low Molecular Hyaluronic Acid Serum, 50ml', 'Torriden', 'DIVE-IN Serum, 50ml', 'Skincare', 'A lightweight hyaluronic acid serum that helps skin feel hydrated.', 55000, 'active', 2),
  (104, '1025 Dokdo Cleanser, 150ml', 'ROUND LAB', null, 'Skincare', 'A foaming facial cleanser for washing away everyday impurities and excess oil.', 49000, 'active', null),
  (105, 'Hyaluronic Acid Watery Sun Gel, 50ml', 'Isntree', null, 'Sun Care', 'A water-based sunscreen gel with hyaluronic acid and a lightweight finish.', 55000, 'active', null),
  (106, 'Ink Mood Glowy Tint — #03 Rose In Mind', 'Peripera', null, 'Makeup', 'A glossy lip tint in shade #03 Rose In Mind from the original Ink Mood Glowy Tint range.', 35000, 'active', 3),
  (107, 'Shadow Palette #01 Sugar Brownie', 'dasique', null, 'Makeup', 'A nine-shade eyeshadow palette with brown tones and matte, shimmer and glitter finishes.', 99000, 'active', 4),
  (1, 'Juicy Lasting Tint', 'Archived', null, 'Retired', 'Retired reference product preserved for existing browser data. Not available for purchase.', 39000, 'retired', null),
  (2, 'Relief Sun Sunscreen', 'Archived', null, 'Retired', 'Retired reference product preserved for existing browser data. Not available for purchase.', 59000, 'retired', null),
  (3, 'Advanced Snail 96 Essence', 'Archived', null, 'Retired', 'Retired reference product preserved for existing browser data. Not available for purchase.', 65000, 'retired', null),
  (4, 'Lip Sleeping Mask', 'Archived', null, 'Retired', 'Retired reference product preserved for existing browser data. Not available for purchase.', 79000, 'retired', null),
  (5, 'Ceramide Ato Lotion', 'Archived', null, 'Retired', 'Retired reference product preserved for existing browser data. Not available for purchase.', 69000, 'retired', null),
  (6, 'Ceramide Ato Concentrate Cream', 'Archived', null, 'Retired', 'Retired reference product preserved for existing browser data. Not available for purchase.', 59000, 'retired', null),
  (7, 'Ceramide Ato Top to Toe Wash', 'Archived', null, 'Retired', 'Retired reference product preserved for existing browser data. Not available for purchase.', 49000, 'retired', null)
on conflict (id) do nothing;
-- END seed_products

-- BEGIN seed_product_images
insert into public.product_images (product_id, url, alt_text, sort_order)
values
  (101, '/products/anua.jpeg', 'Heartleaf 77 Soothing Toner, 250ml', 0),
  (102, '/products/cen.jpeg', 'Madagascar Centella Ampoule, 100ml', 0),
  (103, '/products/torriden.jpeg', 'DIVE-IN Low Molecular Hyaluronic Acid Serum, 50ml', 0),
  (104, '/products/roung.jpeg', '1025 Dokdo Cleanser, 150ml', 0),
  (105, '/products/isntree.jpeg', 'Hyaluronic Acid Watery Sun Gel, 50ml', 0),
  (106, '/products/ink.jpeg', 'Ink Mood Glowy Tint — #03 Rose In Mind', 0),
  (107, '/products/sugar.jpeg', 'Shadow Palette #01 Sugar Brownie', 0)
on conflict (product_id, sort_order) do nothing;
-- END seed_product_images

-- Explicit seed IDs do not advance the identity sequence. Set the next generated
-- value to max(id) + 1, with 107 as the floor so a fresh seed starts at 108.
select setval(
  pg_get_serial_sequence('public.products', 'id'),
  greatest(coalesce((select max(id) from public.products), 107), 107),
  true
);
