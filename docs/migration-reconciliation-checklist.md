# Image migration reconciliation: read-only preparation

> Historical preparation checklist. The user subsequently supplied the recovered SQL and all 32 verification checks; the completed comparison is in [security-schema-verification.md](security-schema-verification.md). Pending cells below belong to the earlier worksheet. Missing migration history remains unresolved and does not authorize replay or repair. Do not rerun SQL as part of repository cleanup.

Prepared November 28, 2026. The user reports that the image-management migration was manually applied, verified, and preserved existing products. This preparation does not repeat installation or assume the original local migration equals the applied SQL.

## November 28 recovered evidence update

The user has now supplied the final approved November 26 SQL and historical dry-run/rollback/precommit/post-commit results. Its identity with SQL Editor execution history is not independently established. It differs from both local files below. See [final deployment readiness](archive/release/final-deployment-readiness.md#2-migration-verification-and-recovered-sql-comparison) for hashes, detailed differences and historical results. Current remote definitions/history still await query-result evidence; the earlier worksheet below predates this recovery. Use the expanded [Phase 4 read-only SQL](final-migration-verification-readonly.sql) for current evidence collection. Do not execute the recovered migration.

## Collect evidence

1. Save the exact SQL executed in Supabase SQL Editor, including any manual edits, execution date and success result. Identify the intended project privately; do not copy credentials or connection strings into documentation.
2. Collect results of [the existing verification queries](../supabase/proposals/product-image-management.verify.sql), then [the supplemental read-only queries](migration-reconciliation-readonly.sql). These files have not been executed in this follow-up. Use a permitted SQL inspection session. The supplemental image-column queries assume the user's reported installation; stop and record any missing-object error rather than fixing schema.
3. Inspect the discovered migration history table only if it exists. Query the version and any available stored SQL statements separately. SQL Editor application can leave the schema installed without an entry in migration history; a missing entry is evidence to reconcile, not permission to replay SQL.
4. Capture the RPC installation comment and full definitions. The proposal's marker identifies its inner payload; it is not a substitute for comparing actual definitions, all policies, grants, constraints, triggers and bucket settings.
5. Preserve #108 image evidence before and after any user-authorized manual operation: image row ID, storage_path, URL, sort_order and product image_version. SQL recreates image rows; compare ordered storage paths and path sets separately from row IDs.
6. Review Storage object sizes and unreferenced counts without deleting anything. Existing objects above the new application output cap are preserved and may still need a hosted-delivery decision. Unlinked objects can be in-flight uploads or uncertain commits.

## Local comparison anchors

SHA-256 captured from the unchanged files on November 28:

| Artifact | SHA-256 |
| --- | --- |
| `supabase/migrations/20261119000100_product_image_management.sql` | `2a6426f3765434fbcafc49ffa2ea8b61e1cc061f5552b17813c00eaaa965068f` |
| `supabase/proposals/product-image-management.proposed.sql` | `cc070669c3ae9814bc378fb5945b4377b812217794bcee99aca3196d942c3b98` |

The proposal differs from the migration: transaction/timeouts/preflight, installation marker and partial-installation guards, nonnegative version constraint, old-parent version bump on image reassignment, trigger-function ACL changes, and stronger JSON/status validation. Neither local artifact is certified as the exact applied SQL. Saved SQL snippets contain queries, not authoritative execution results.

## Comparison worksheet

| Item | Local migration | Reviewed proposal | Exact applied SQL | Current remote definition |
| --- | --- | --- | --- | --- |
| Image columns, defaults, constraints | Available | Available | Pending | Pending |
| RPC body, invoker security, ACL/search_path | Available | Available | Pending | Pending |
| Trigger function, ACL and enabled trigger | Available | Available | Pending | Pending |
| Effective table/column/sequence grants | Available | Available | Pending | Pending |
| All applicable RLS/Storage policies | Available | Available | Pending | Pending |
| Private bucket, WebP MIME and size limits | Available | Available | Pending | Pending |
| Migration version and stored statements | File version only | Outside migrations | Pending | Pending |
| #108 identity/path/version and sequence state | Not live evidence | Not live evidence | Prior verification reported | Fresh snapshot pending |

Record differences before proposing a reconciliation. A reviewed history-alignment plan and an actual schema change are separate decisions. Do not create a duplicate migration to make a status check green.

No `db push`, migration repair, reset, seed, DDL, grant/policy change, role change, product mutation or storage cleanup is part of this preparation. No remote query was run by the agent. Any later change to remote state needs explicit approval.
