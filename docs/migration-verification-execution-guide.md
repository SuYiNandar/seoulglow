# Read-only remote verification: exact execution guide

> Retained verification procedure. Both read-only queries were subsequently run by the user and their results reviewed in [security-schema-verification.md](security-schema-verification.md). Pending-evidence and release-approval language below records the earlier stage. The [production release record](production-release-report.md) documents deployment; no SQL rerun is requested.

Reviewed November 28, 2026. No remote SQL was executed by the agent.

## Consolidated execution (preferred; supersedes the per-statement steps below)

Run [the complete consolidated SQL](final-migration-verification-consolidated.sql) once. It returns one row containing `verification_json`: all 32 original result sets under named keys, expected comparison targets, role/database context and one statement snapshot. Empty results remain `[]`; null values remain null. Export/copy the full cell without truncation. This query has been statically reviewed, not remotely executed. Missing required application objects or inaccessible metadata can produce an error; return the error instead of repairing anything.

Only if `checks.A01_object_discovery[0].migration_history` is non-null, run [the optional migration-history SQL](final-migration-history-optional.sql). It returns one `migration_history_json` cell containing all versions and the target row's version/name/statements. It handles absent optional name/statements columns; it requires the history table and SELECT access. Skip it and report that fact if the table is absent. No database changes occur in either query.

These two files preserve all earlier checks; the original 32-statement file is unchanged. Expected values are comparison targets, not automatic PASS labels. Return both complete results privately. After comparison clears critical issues and publication targets are identified, request one combined commit/push/deployment approval.

## Safety review

[The exact SQL to run](final-migration-verification-readonly.sql) contains 32 active statements: SELECT queries and one WITH query whose CTE and final statement are SELECTs. Manual inspection and a comment/string-aware lexical check found no DDL/DML, application RPC execution, sequence advancement, SELECT INTO, row-lock clauses, advisory locks or administrative mutation functions. The function calls inspect built-in catalogs, definitions, permissions and aggregates. Reading a function definition does not execute that function; has_function_privilege checks access without invoking the function.

Reviewed file SHA-256: `631fd1c358b01b3fa991b7aa4953751900cb92426cfe177786a596312106ed98`.

The file remains unchanged by this review. This is a static read-only review, not proof that it has executed successfully against the remote PostgreSQL version and inspection role. Ordinary reads can take normal database read locks and consume resources; there are no explicit blocking/maintenance operations.

No authorized remote SQL connector, database connection environment, pgpass/service configuration or Supabase database password was available. Existing local application configuration contains public Supabase app settings only. Those settings cannot provide full privileged schema/history evidence. Local-runtime secrets are not authorization or connection details for the remote database and were not used.

## Exact SQL Editor steps

1. Open the intended existing Supabase project → SQL Editor → New query.
2. Open `docs/final-migration-verification-readonly.sql` and copy its contents unchanged into the editor. **Do not use the recovered permanent migration SQL.**
3. Select and run each complete active statement, including its ending semicolon, individually. Save each result set privately before moving on; this avoids relying on the editor retaining intermediate results from a multi-statement run. Empty result sets are meaningful and should also be recorded. Use an authorized inspection role that can see full metadata; no role/grant changes are requested.
4. Run section A first (line 8). If expected tables are absent, record that and stop dependent sections. Information-schema visibility can be limited by role: record access errors rather than treating them as missing schema.
5. For migration history, if A confirms `schema_migrations` exists and exposes the appropriate columns, separately run the exact optional queries below. They are commented out in the file to avoid errors where the history table/columns are absent:

   ```sql
   select version
   from supabase_migrations.schema_migrations
   order by version;
   ```

   Only if `statements` exists:

   ```sql
   select version, statements
   from supabase_migrations.schema_migrations
   where version = '20261119000100';
   ```

6. Continue B (line 24), C (54), D (83), E (140), F (150), G (182), retaining all result sets. If an expected object/column is missing, stop that dependent query and report its exact error. Do not create or repair anything.
7. Provide the exported results, labelled by section/query, without credentials, tokens, auth-user records or connection strings. Product IDs, ordered image paths and definition/policy text are needed for this comparison; keep exports private rather than committing them automatically.

No install, migration, repair, upload, cleanup or application-function invocation belongs in this procedure.

## Expected comparison against the recovered approved SQL

Recovered file SHA-256: `88ebdb6e551301599b808e2cf50965c1c7022447ed496c11c0ae5a76864f4394`. Its identity with SQL Editor execution history remains unverified.

| Evidence | Expected target / interpretation |
| --- | --- |
| History | Report actual row/statements, including absence. Manual SQL Editor application need not register history; missing history never authorizes replay. |
| Columns/constraints | products.image_version integer NOT NULL DEFAULT 0 with nonnegative check; image_create_key uuid unique; product_images.storage_path text unique with format check; sort_order constrained to 0–4. Compare all other definitions with existing application requirements. |
| RPC | Exact save_product_with_images(integer,integer,uuid,jsonb,jsonb), invoker security, empty search_path; complete body compared, including input validation, admin check, optimistic version check, create-key serialization and retained path handling. authenticated EXECUTE true, anon false, no PUBLIC EXECUTE. |
| Marker | `SeoulGlow reviewed image migration payload md5=5862056a3c616764950aae647b6ff26f`; comment alone does not prove absence of drift. |
| Trigger | Enabled AFTER INSERT/UPDATE/DELETE row trigger on product_images invoking bump_product_image_version; invoker/empty search_path; increments new/deleted parent and old parent on reassignment. PUBLIC/anon/authenticated direct EXECUTE revoked. |
| Helper/profile | Existing is_admin is boolean, stable, security definer with empty search_path and authenticated EXECUTE. The recovered SQL permits existing anon EXECUTE; inspect body and profile RLS rather than treating that permission alone as a vulnerability. anon/authenticated effective profile role INSERT/UPDATE must be false. |
| Grants | authenticated SELECT image_version/image_create_key; anon/authenticated SELECT storage_path; authenticated write grants required by invoker RPC and DELETE on images; product/image sequence USAGE. Inspect inherited/table-wide privileges and RLS together. |
| Policies | Full products/images/profiles RLS enabled and policies reviewed; no broad policy may bypass intended isolation. Four expected Storage policies: admin own-prefix upload, admin read, admin delete only unreferenced paths, public linked-active read. The recovered SQL qualifies outer storage.objects.name. Compare every applicable policy, not only the four names/count. |
| Bucket | product-images bucket `public` field **false**. file_size_limit 5242880 and allowed_mime_types `{image/webp}`. This 5 MiB historical bucket limit differs intentionally from the application's stricter 4 MiB output cap. |
| Integrity | Invalid versions/positions/prices, duplicate keys/slots/paths, orphan rows and missing referenced objects should be zero/empty. Investigate gaps or path/URL mismatches before release. Preserve #108 snapshot unchanged. |
| Storage sizes | Report objects above 4194304 bytes and unknown sizes. Above-cap objects need hosted-delivery assessment; unreferenced objects are not automatically safe to delete. |

Historical November 26 results (14 products/7 images, rollback absence, post-commit bucket/version/RPC present and four policies) support installation then. They do not certify current definitions or permissions. Later evidence has 15 products, including #108; no historical count should be imposed as a current invariant.

## Release gate

Current remote security/compatibility findings remain **pending evidence**, not PASS. Once results arrive, compare definitions and privileges before proposing any changes. Do not repeat completed UI/test audits. GitHub/Vercel preparation is already in [the readiness report](archive/release/final-deployment-readiness.md).

After the comparison clears critical issues, prepare a concrete reviewed file allowlist, commit description, target repository/branch, deployment project/host/environment and smoke-test scope, then request **one combined approval for commit, push and deployment**. No such actions are authorized by this guide. Any necessary schema/history change remains a separate decision; do not reapply or repair migrations.
