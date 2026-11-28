SELECT 'products' AS table_name, COUNT(*) AS total_rows
FROM public.products

UNION ALL

SELECT 'product_images' AS table_name, COUNT(*) AS total_rows
FROM public.product_images;