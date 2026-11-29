# Remote schema and security comparison

> Snapshot evidence, not a new audit. The closing account/project discovery notes predate deployment; see the [production release record](production-release-report.md) for the later outcome. The schema comparison and disclosed sequence-privilege/migration-history limitations remain preserved below.

Reviewed November 28, 2026. The user executed the read-only SQL; the agent did not rerun it or modify the database. Result snapshot: 2026-11-28 13:28:11 UTC (20:28:11 Asia/Bangkok), inspection role postgres. All 32 named check results are present.

## Evidence

The full JSON at the user-provided Downloads path was read, along with the complete TXT rendering. JSON is the authoritative structured export: the TXT is a three-line Markdown/HTML rendering with escaped quotation artifacts and is not directly parseable as JSON. Neither raw file is copied into the repository or included in the proposed commit.

| Evidence | SHA-256 |
| --- | --- |
| `seoulglow-verification-result.json` | `d86beed8bf4954d040ee0e7f7aa41f45d5edb973fcc5d2dc74c469350a64beb7` |
| TXT rendering | `6bd5f217dd9c1be75707b848632538ef968b1f33b33722d3ecb892ff8ba07049` |
| Recovered approved migration SQL | `88ebdb6e551301599b808e2cf50965c1c7022447ed496c11c0ae5a76864f4394` |

The recovered file's historical execution identity is still not independently established. Current definitions can nevertheless be compared directly with its contents.

## All checks reviewed

| Checks | Comparison outcome |
| --- | --- |
| A01–A02: objects/history columns | Required tables exist; history has version/statements/name. Separate user-supplied history result has versions 20261114000100 and 20261114000200 and no target row. |
| B01: table security | RLS enabled on products, product_images, profiles, storage.objects and storage.buckets. FORCE RLS false is not a mismatch: normal client roles are not owners; the app must keep using public credentials/user sessions, never service-role. |
| B02: columns | Products integer ID/by-default identity and images bigint ID/always identity match the base schema. Image version integer NOT NULL DEFAULT 0, create key uuid, nullable text storage path match the recovered migration. Existing field types/nullability/defaults are compatible with the inspected application. |
| B03–B04: constraints/indexes | Validated nonnegative version, unique create key, unique/format-checked storage path, 0–4 positions and unique per-product positions are present. Base price/status/text/FK constraints remain; no inbound FK to image IDs was found. Supporting/unique indexes agree with these constraints. |
| C01: definitions | RPC and trigger function PL/pgSQL bodies match recovered SQL **exactly**, including comments/whitespace within their bodies. Signatures, return types, invoker security and empty search_path agree. is_admin matches the base helper's UID/profile-role check, boolean/STABLE/SECURITY DEFINER/empty search_path. |
| C02–C03: function grants | RPC authenticated EXECUTE true, anon false, no PUBLIC grant. Trigger function direct anon/authenticated EXECUTE false. Owner/service_role grants remain, consistent with managed defaults. Existing anon is_admin EXECUTE is explicitly allowed by the recovered SQL and does not grant admin identity. |
| D01: trigger | Enabled O, AFTER INSERT/DELETE/UPDATE, per row, correct image-version function; body bumps both parents on reassignment. |
| D02–D03/D06–D07: grants | Required column SELECT/INSERT/UPDATE and image DELETE permissions are present. Effective anon/authenticated role INSERT/UPDATE on profiles.role are false. Table-wide INSERT/UPDATE false is compatible with explicit column grants. Authenticated writes remain subject to admin RLS. |
| D04–D05: sequences | Correct product/image ID sequences; last values 108 and 18 agree with observed maxima/#108 images. Other sequence last_value null is not treated as corruption. No sequence was advanced/reset. |
| D08: sequence privileges | Both anon and authenticated have USAGE, SELECT and UPDATE on both sequences. Excessive privileges: separate security-hardening finding below, not a migration-history mismatch. |
| E01: all returned policies | Product/image writes require admin; public reads require active products. Profile own/admin reads and own updates do not override denied role writes. Exactly four Storage policies, with own-prefix admin upload, admin read, deletion only when unreferenced, public read only for linked active products. Qualified outer objects.name references agree with recovered SQL. No unexpected permissive storage.objects policy appears. |
| E02: bucket | product-images private, WebP only, 5,242,880-byte limit. Matches recovered SQL; application cap remains stricter at 4,194,304 bytes. |
| F01–F03: counts/values | 15 products: 8 active, 7 retired; 10 images. Invalid versions/prices/positions zero. |
| F04–F09: integrity | Duplicate positions/paths, noncontiguous or excess galleries, invalid paths/URLs empty. Orphan image rows and duplicated creation keys zero. |
| F10: #108 | Active, image_version 23, images 16/17/18 at positions 0/1/2. IDs, ordered storage paths, status and version match the saved E2E baseline exactly. Raw paths are deliberately not reproduced here. |
| G01–G03: Storage | Missing objects empty; 3 objects, all referenced; oversize/unknown-size inventory empty. No existing-object response-size blocker identified by this snapshot. |

No critical schema/security incompatibility was found within the provided checks. This is snapshot/schema evidence, not proof of a live product-write lifecycle or every possible exposed function/integration.

## Sequence privilege assessment

USAGE permits nextval; UPDATE permits nextval and setval; SELECT permits reading sequence state/currval. Therefore these grants are real capabilities, and table RLS does not remove them. If a caller can reach a sequence-manipulation SQL path, setval could move the counter backwards and cause primary-key collisions on future inserts, or forwards to exhaustion. nextval can also consume identifiers. These operations do not edit existing product rows, but can affect availability of future creates. Sequence changes are not rolled back like normal row changes. No nextval/setval exploit test was attempted.

The normal public Supabase key is not a direct PostgreSQL login or arbitrary-SQL endpoint. PostgREST RPC requires an exposed callable function; sequence grants alone do not create such an endpoint. The three supplied function definitions expose no arbitrary sequence-reset path: the RPC requires admin identity before work, the helper only checks UID/role, and the trigger cannot be called directly by client roles. Anonymous table INSERT/UPDATE permissions on products/images are denied. No public sequence exploit has been demonstrated.

Limit: the export inventories three function names, not every function in every exposed schema or external integration. A narrowly scoped read-only GET of the anonymous API description was attempted to assess reachability; networking failed, so no live API inventory was obtained. No SQL was rerun. Full absence of other callable wrappers is not certified.

**Release disposition:** a non-blocking least-privilege/conditional availability finding for the app-only release, with its unverified API-reachability scope explicitly disclosed for combined approval. It is not called harmless or fixed. If an arbitrary callable wrapper/direct low-trust SQL access is later found, reassess severity before release. A separate approved hardening change should consider removing unnecessary anonymous sequence grants and restricting authenticated rights to required usage, after dependency review. No permission change is included in this release.

Sources: [PostgreSQL sequence functions](https://www.postgresql.org/docs/18/functions-sequence.html), [PostgREST function exposure](https://docs.postgrest.org/en/v16/references/api/functions.html).

## App deployment versus history reconciliation

The installed image functionality matches the recovered SQL while migration history lacks its version. This is consistent with manual SQL Editor application but does not independently establish execution history. Missing history is **not an app-only deployment blocker** when build/deploy executes no migration. Preserve current SQL/history unchanged. No db push, replay, repair, seeds or schema changes are part of this release.

## Remaining release boundaries

Live writes/private draft-image integration and hosted behavior remain unverified as documented in the E2E report. Existing mock/browser and automated validation is not rerun in this comparison. Production smoke tests should cover read-only storefront/images, anonymous admin denial, headers/cache behavior, responsiveness and runtime/network errors after deployment; authenticated reads require an available browser session/user sign-in. No fixture or existing-product writes are authorized.

GitHub authenticated owner SuYiNandar has three listed repositories and no seoulglow target; direct target lookup returns 404. Prepare private SuYiNandar/seoulglow on main, subject to final creation/existence checks. Vercel has no connector or local project link. Browser inspection was rejected by automatic approval review as repeating earlier browser automation, so its authenticated account/project existence remains unverified. Obtain explicit approval to inspect that dashboard as part of the combined release authorization; do not bypass the rejection through another browser-control route.
