BEGIN;

SELECT set_config(
    'request.jwt.claim.sub',
    (
        SELECT id::text
        FROM auth.users
        WHERE email = 'admin-placeholder@example.invalid'
    ),
    true
);

SET LOCAL ROLE authenticated;

SELECT
    current_user AS database_role,
    public.is_admin() AS admin_access,
    (SELECT COUNT(*) FROM public.profiles)
        AS visible_profiles,
    (SELECT COUNT(*) FROM public.products)
        AS visible_products;

ROLLBACK;