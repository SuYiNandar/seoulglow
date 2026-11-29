# SeoulGlow final readiness audit

> Historical record preserved from an earlier milestone. Its test counts, pending items, and execution instructions describe that milestone, not current authorization or deployment status. See the [documentation index](../../README.md) and [production release record](../../production-release-report.md). Do not replay database setup or migrations from this archive.

Audit date: November 28, 2026 (Asia/Bangkok). CSC350 deadline: November 30, 2026.

**Current follow-up:** the user approved focused upload-size and image-cache fixes after the investigation. See section 11 for implemented changes and final validation. Sections 1–4 and 6–10 retain the investigation baseline; their proposed upload/cache work is superseded by section 11. The Next.js navigation investigation is closed (section 5).

## 1. Investigation baseline and evidence boundaries

**Suitable for continued academic-demo rehearsal; production readiness is not certified.** TypeScript, ESLint, 162 automated tests and the Webpack production build pass in this audit. The default Turbopack build encounters a local worker/port permission failure. Important remaining gates are migration provenance, authenticated image-operation rehearsal, hosted upload limits, production Auth settings, and browser QA.

This was investigation and reporting only. No application source, test, migration or configuration was edited. No remote database/storage writes, migration commands, commits, pushes or deployment were performed. No credentials were printed. This report is the only intentional repository edit from this audit; validation also writes ignored build artifacts.

Evidence labels used below:

- **Local execution:** a command or isolated mock experiment executed in this audit.
- **Source review:** implemented behavior inspected, without claiming a live pass.
- **User-reported live:** the supplied project context reports successful migration application, preserved existing products, and verified admin create/read/price update/single- and multiple-image uploads. These results were not independently repeated here.
- **Pending:** requires browser, authenticated environment, hosted deployment, or SQL evidence not collected here.

Repository recovery covered README, final refactor report, professor guide, presentation guide, historical audit and QA checklists; three migrations; proposal/verification SQL and saved SQL snippets; admin forms/picker/API; image processing/cleanup/delivery; auth guards/clients/redirects; public catalog; browser stores; and all seven test files. Historical reports were treated as evidence of earlier work, not current verification.

Git starts with eight modified tracked files and many untracked application/docs/test/migration directories. Only 17 files are currently tracked; the implemented APIs, libraries, tests, migrations and documentation are not yet tracked. A clean checkout of the committed revision would not reproduce this workspace. Preserve all existing changes and review an explicit staging list before any eventual commit. Do not blindly stage environment files.

## 2. Completed features and actual persistence

| Feature | Current implementation and evidence |
| --- | --- |
| Catalog and product details | Supabase-backed active-product reads using an anonymous, cookie-free client; explicit public fields; integer satang mapping; ordered images; missing/retired products unavailable. Source review and mocked tests pass. No fresh remote catalog check in this audit. |
| Authentication/admin authorization | Supabase Auth cookies; server `getUser()` and database profile role; page guards and independent API guards. Local mocked auth tests pass. Real production sessions/redirects pending. |
| Admin product create/read/update | Multipart POST, validation, sanitized uploads and transactional RPC. User reports live create/read/price and uploads verified. Mock tests pass locally; not a new live certification. |
| Draft/active transitions | Form supports both; RPC updates status; public readers filter active. Implemented, but actual round-trip transitions pending. |
| Retirement | PATCH conditionally updates status/version; preserves product ID and image records; refuses stale/repeated retirement. Mock tests pass; live rehearsal pending. No hard-delete endpoint. |
| Image management | Maximum five images; primary is index zero; replace/remove; ID references for saved images; new file uploads only; version conflict detection. Unit/mock tests pass; full live operation matrix pending. |
| Cart/wishlist | Browser localStorage with runtime validation and coordinated writes. Not account-linked Supabase records. |
| Customer orders/checkout | Browser-local demo orders; no payment, stock reservation, server transaction or durable server idempotency. Saving order precedes conditional cart clear. Tests cover failure and concurrent browser workflows. |
| Customer reviews/ratings | Browser-local reviews and edit conflicts, independent of Supabase review tables/admin moderation. |
| Admin dashboard/orders/customers/reviews | Fictional in-memory records from `AdminDemoProvider`; reset on reload. Metrics are not actual sales/customer analytics. |
| Unconfigured admin products | Explicit separate demo fallback only when persistence is unconfigured; configured connection failures show errors and disable creation. Demo changes do not update the public shop. |

Public catalog synchronization occurs on collection mount, window focus and an in-tab save event (`lib/catalog/use-catalog.ts`), not real-time database subscriptions. Existing detail pages/tabs may need navigation or reload. Cart additions and checkout independently recheck availability/prices. Do not promise immediate updates to every already-open tab.

## 3. Image-path incident and outstanding behavior

### Product #108: what the code establishes

`ProductImagePicker.tsx` has **Make primary**, **Replace**, **Remove**, selection and drag/drop upload. Drag/drop adds files; it does not reorder existing tiles. There is no general move-left/right or arbitrary drag-sort control. `makePrimary(images, index)` moves that entry to the front, preserving the relative order of the rest; primary selection is the available reorder operation.

Saved images are initialized with `saved` metadata and no `file` in `ProductForm.tsx`. `makePrimary` keeps the same entry objects. `admin-client.ts` serializes these entries as `{ id }`; only entries with `file` become multipart file fields. `admin-api.ts` retains IDs, validates product ownership and uploads only file entries. Each actual upload receives a new UUID WebP path, even if the same original photo is selected again. Replacement deliberately discards the previous saved reference and substitutes a new file entry.

Both local SQL versions read the retained URLs/storage paths, then delete/reinsert the entire image-row list transactionally. Consequently:

- **Image row IDs can change on every save**, including a field-only save. This is expected from this implementation.
- **Storage paths should remain the same for all retained images** on a pure primary change. Row-ID churn does not explain new storage paths.
- A display sorted by position will show different paths at the same row positions after a reorder. Compare the entire before/after path set, not positional equality.
- Replacement or newly selecting/dropping photos creates new paths. Saving an editor that still contains unsaved file selections also uploads those files.

**Local execution:** an isolated in-memory experiment loaded the actual `makePrimary` and `saveManagedProduct` functions, mocked fetch/window, and selected the third of three saved images. The submitted order was IDs `[3,1,2]`, multipart contained only `payload` (zero files), and original path values were unchanged. No network or database calls occurred. This verifies client serialization, not the live SQL installation.

**Conclusion:** no reproduced pure-primary path-changing defect. The reported two path changes remain unexplained without the original request and before/after records. Replacement, outstanding file selections, positional comparison, or different deployed SQL/code are plausible explanations, not established causes. Do not implement a speculative reordering fix.

### Manual evidence needed for #108

The user should perform the following separately authorized remote-write rehearsal; the auditor did not execute it:

1. Reload the product list and reopen #108 so every image is saved metadata. Capture product ID/status/image_version and each image's ID, storage_path, URL and sort_order. Label photos A/B/C by content/path.
2. Use only **Make primary** on C. Do not select/drop/replace files. In DevTools inspect POST FormData: ordered saved IDs only, no `file-*` fields. Redact cookies, tokens and headers before sharing evidence.
3. Capture the response and fresh read-only SQL result. Expected path set is unchanged, order is C/A/B, and version increases. Row IDs may all change; the version may advance by more than one because image-row triggers also increment it.
4. Refresh admin and storefront/detail pages. Confirm order/primary persist and all images load. Compare paths by identity, not just by sort position.
5. In separate runs replace exactly one image, then remove one, then remove the primary. Expected: replacement changes exactly one path; removal removes one reference; next remaining image becomes primary. Verify old storage objects are deleted only after successful metadata commit or visibly reported for cleanup.
6. If an ID-only request produces new paths, preserve the request, response, exact running revision/build and remote `pg_get_functiondef` output. That would justify investigating SQL/runtime drift or a server defect.

### Recovery, concurrency and cleanup

| Area | Evidence and limitation |
| --- | --- |
| Refresh persistence | Server reload reads sorted database image rows. Actual #108 reorder/replace/remove persistence remains pending. |
| Concurrency | API rejects stale versions before upload; RPC locks product and checks version again. Mock test covers initial stale rejection; actual simultaneous PostgreSQL sessions not tested. |
| Duplicate saves | Product form has immediate `savingRef`, state, disabled controls and prevented dialog close. Creation retry key is reused while that form remains mounted. RPC advisory lock/unique key protect concurrent retries in SQL source. Reloading/closing the form loses its create key, so retry protection is not durable across a new editor session. |
| Failed save | Fields and selection remain in the open form; 409 blocks further saves and reloads the list until the editor is reopened. Uncertain-save messages ask for reload before retry. SQL should roll back fields and metadata together; this has not been PostgreSQL-executed here. |
| Cleanup | Confirmed SQL errors attempt cleanup of new uploads; successful saves remove replaced/removed paths; storage policy refuses referenced-file deletion. Transport uncertainty deliberately preserves uploads because the transaction may have committed. |
| Orphans | Cleanup is best effort; a process crash, uncertain transport or failed deletion can leave objects. No periodic orphan reconciliation exists. Never delete based on object age alone; first compare all references and allow for in-flight saves. No remote storage inventory was obtained. |
| Cleanup feedback | Successful metadata save can warn that unused uploads remain. Some failure cleanup return values are ignored; later inventory is still necessary. |

## 4. Security findings

No confirmed authorization bypass or credential exposure was found in the reviewed application source. This is not certification of the remote policy state.

| Priority | Finding and evidence | Proposed follow-up |
| --- | --- | --- |
| P1 | Private/draft image responses use `Cache-Control: private, max-age=3600` in `app/api/product-images/file/[...path]/route.ts`, including authenticated fallback responses. Browser reuse can outlive logout, role removal or product retirement. `private` prevents shared caching but does not require reauthorization for each browser reuse. | With approval, use no-store for authenticated/private delivery (or all proxy images) and test logout/retirement/role changes. Already downloaded bytes cannot be revoked. |
| P1 verification | Source SQL enables RLS on nine tables, limits profile updates to safe columns, derives admin from profiles, withholds product deletion, and uses invoker-security image RPCs. The remote applied version and all effective grants/policies are unavailable. Permissive policies combine; one unexpected policy can broaden access. | Collect actual definitions and run anonymous/customer/admin denial checks. Include direct REST/RPC/Storage access, not just app routes. Check `is_admin()` execution privileges and anonymous policy evaluation in the actual installation. |
| P2 | No app-level rate limiting for auth/upload; multi-image decoding and body buffering consume memory/CPU. Auth provider protection alone does not establish application abuse controls. | Review actual hosted protections and add bounded controls if opening beyond a controlled academic demo. |
| P2 | API field validation is stricter than direct database constraints (e.g. API positive price versus DB nonnegative). Authorized direct DB writes can bypass UI validation/version conventions for field-only edits. | Treat DB and API guarantees separately. If direct admin writes are supported, design equivalent invariant/version enforcement after approval. No customer mutation bypass was demonstrated. |

Verified in source/tests:

- Admin layout and pages call `requireAdminPage`; both admin API routes independently guard reads/writes. Anonymous -> 401, customer -> 403, auth failure -> 503; page redirects remain server-side. Missing configuration can return 503 before checking identity.
- Mutation endpoints reject cross-origin and missing Origin; product ownership of retained images is checked before RPC. Login ignores client-supplied roles. Redirect helpers reject external/protocol-relative/backslash/CRLF targets.
- Browser/server Supabase clients use public configuration and the caller's session; source scan found only expected public env references and no service-role usage. Real env files were not printed or scanned into this report; historical Git/hosting secret exposure was not audited. `.env*` is ignored except `.env.example`.
- Local SQL intends a private WebP-only 5 MiB bucket, admin uploads under the caller UUID, active-linked anonymous reads, admin private reads and unreferenced-only deletion. Existing bucket settings are preserved by `ON CONFLICT DO NOTHING`; verify them remotely rather than assuming enforcement.
- Image proxy restricts path format, tries anonymous authorized Storage download first, and falls back only after admin authorization. Draft/retired images must fail anonymously; unlinked objects should be admin-only. Active photos are intentionally public through policies despite the bucket being private.
- Sharp decodes/re-encodes files, strips metadata, bounds file size/pixels and rejects corrupt/format-spoofed files. Animation rejection is present in source but lacks a dedicated animated-fixture regression test.
- Supabase structured query builders/RPC arguments avoid SQL string construction. No `eval` or `dangerouslySetInnerHTML` usage was found in the scanned application paths. This is source review, not a penetration test.

## 5. Next.js navigation insight — complete

The user supplied the completed OpenCode investigation: `instant = false` is intentional; dynamic admin rendering, authentication guards and redirects must stay unchanged. OpenCode reported passing TypeScript, ESLint, 162 tests and a production build, plus an unauthenticated admin HTTP 307 redirect to login. Authenticated browser verification remains pending. These are attributed prior results, not repeated verification in this follow-up.

No new performance investigation was performed. No Suspense, authorization caching, guard, redirect or dynamic-rendering change was introduced. Do not reopen this item without new regression evidence.

## 6. Missing critical tests

The 162 tests combine real validators/image decoding with simulated React hooks/storage and mocked Supabase. SQL tests inspect text patterns; they do not run PostgreSQL or prove RLS. No coverage percentage or automated real-browser suite was produced.

Priority additions, subject to approval for test-file changes:

1. Three previously saved Storage images: primary-only save must send IDs only, upload zero files, preserve path set and ordered persistence after refresh. Add one-replacement and one-removal cleanup tests with non-null storage paths. Current API fixture's retained image has a null storage_path and the mock RPC does not faithfully recreate rows/version triggers.
2. ProductForm rapid double-submit, disabled picker/dialog state, error preservation, conflict/reopen and uncertain-create retry behavior. Picker unit tests do not prove the full form flow.
3. Disposable local PostgreSQL integration (separately approved setup): actual RPC order/path preservation; transaction rollback; version trigger behavior; concurrent editors/creates; retained-reference deletion protection; RLS and effective grants for anonymous/customer/admin. Do not run migrations against the remote project to implement these tests.
4. File proxy anonymous active/draft/retired/unlinked cases, customer denial, admin fallback, malformed paths and cache headers after logout/status change. No dedicated proxy authorization matrix exists in the current suite.
5. Actual animated images, over-25-megapixel input, body-stream overflow without Content-Length, partial upload failure after earlier successes, cleanup refusal/failure, RPC success followed by failed reread, and interrupted transport.
6. Real-browser Auth callbacks/session refresh, status transitions, retirement synchronization, gallery refresh, native dialog keyboard/focus behavior, 375/390/768/1024/1440px widths, zoom/reduced motion and image loading. Hosted checks must include request sizes near the platform limit.

## 7. Migration history risks and safe reconciliation evidence

The user reports the image migration was manually applied and verified, preserving existing product records. **Do not reapply it based on outdated documentation.** This report did not query the remote database or repair history.

There are three ordered local migrations. `20261119000100_product_image_management.sql` is not equivalent to `supabase/proposals/product-image-management.proposed.sql`. The reviewed proposal adds a transaction, timeouts, installation preflight, payload marker, partial-installation guards, nonnegative image-version constraint, old-parent invalidation when an image changes product, trigger-function ACL restrictions, and stronger JSON null/type/status validation. It still describes itself as a blocked/unexecuted proposal. Saved `supabase/snippets/*.sql` contain inspection queries, not a definitive applied SQL artifact or their results.

Required evidence before proposing a history reconciliation:

1. Exact SQL actually executed, its date/project identity, execution outcome and any edits made in SQL Editor. Store a reviewed, non-secret artifact/hash; a filename match alone proves nothing.
2. Fresh read-only results from `supabase/proposals/product-image-management.verify.sql`: columns/defaults, all constraints, trigger definitions/enabled state, RPC/helper definitions/owners/security/search_path/ACLs, table/column/sequence grants, every applicable RLS/Storage policy and bucket settings. Include the RPC comment marker if present; compare definitions as well as the marker.
3. Discover `supabase_migrations.schema_migrations` first; if present, inspect relevant version/history entries and available SQL statements. Manual SQL execution may not have recorded a migration row. Do not create history tables or mark a version applied during investigation.
4. Product/image counts and identities, #108 image snapshot, sequence state, duplicate-slot checks and storage-reference inventory. No need to export user/customer data or credentials.
5. Side-by-side comparison: local original, proposal, exact applied SQL and current definitions. Identify whether drift is intentional and whether a clean local replay produces equivalent objects. Choose a reviewed reconciliation plan only after this comparison.

No `supabase db push`, reset, seed, migration repair, proposal execution or remote schema changes are authorized by this audit. A successful UI save does not establish history parity or prove all deny policies.

## 8. Deployment blockers and documentation accuracy

### Hosting/upload contract (P1)

The UI advertises five files at 5 MiB each; request reader/proxy permit 26 MiB. This exceeds Vercel's default inbound limit. Vercel announced a 20 MiB opt-in on November 20, 2026 requiring `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1` and performance 4 GB functions; even that is smaller than the app's advertised worst-case multipart batch. See the [official announcement](https://vercel.com/changelog/vercel-functions-now-support-request-bodies-up-to-20mib). Increasing `proxyClientMaxBodySize` alone does not alter hosting limits.

The image proxy can also return a processed image up to 5 MiB; Vercel documents a 4.5 MB response payload limit. The current handler returns a downloaded Blob without an explicit streaming architecture. Verify the actual deployment response path; do not assume inbound beta opt-in fixes responses. See [Vercel response payload guidance](https://vercel.com/docs/errors/function_response_payload_too_large).

Proposed near-deadline approach: approve a conservative total upload/output size contract compatible with the chosen host, with matching UI/server validation and clear handling of non-JSON 413 responses. A different upload/delivery architecture is a larger decision and must preserve server sanitization and authorization. Current client calls `response.json()` unconditionally; a platform HTML/plain-text error falls through to generic uncertain-save feedback.

### Deployment configuration and rehearsal gates

- No project-specific `vercel.json` or Node engine pin was found. Their absence alone is not a failure; framework detection may suffice, but actual dashboard settings were not inspected. Current Node is 24.19.0, npm 11.17.0. Lockfile/install reproducibility on a clean checkout remains pending.
- Build command: verified `npm run build -- --webpack`. Default script uses Turbopack and fails locally with worker port EPERM. Do not infer the same failure on Vercel; either test the hosted default or explicitly choose the verified build override with approval.
- Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (anon/publishable, never service-role), and `NEXT_PUBLIC_SITE_URL` separately for the intended environment. Site URL must be the correct HTTPS origin, not localhost; public values are embedded at build time where used in client code.
- In Supabase Auth, verify Site URL and allowed redirects for the intended production/preview origin, including `/auth/callback` and password-reset routing. Inspect email templates if `/auth/confirm` token-hash flow is used. Rehearse registration confirmation, invalid/expired links, login/logout and recovery on the real target domain. No emails or Auth setting changes were made here.
- Images use local app URLs/private Storage delivery rather than arbitrary external hosts; picker uses unoptimized previews. Verify deployed image endpoints, Sharp packaging and draft/active access. Public fallback and gallery tests pass locally, but no hosted image request was made.
- Loading/retry/empty states and native modal dialogs exist; gallery keyboard behavior, field associations, touch-target styles and reduced-motion CSS have test/source evidence. Actual overflow, contrast across states, focus restoration, screen-reader announcements and native file controls are not certified. Existing QA checklist supplies browser steps.
- No CI workflow was found. Many essential files remain untracked; review and capture the complete deliverable before deployment, with explicit approval for any commit/push.

### Documentation requiring correction (P1 before presentation)

README, professor guide and presentation guide still state the remote image migration is missing/unapplied. They should now attribute the successful migration and basic live CRUD to the user's recent verification and link remaining checks to this audit. Historical audit/refactor reports should remain dated, with a superseding pointer rather than rewriting their past observations. Earlier vulnerability counts are superseded by this audit's successful zero-finding npm result. No other documentation was changed during this reporting-only pass.

## 9. Investigation-baseline validation results

| Check | Result |
| --- | --- |
| `npm run typecheck` | PASS, exit 0. |
| `npm run lint` | PASS, exit 0. |
| `npm test` | PASS, 162/162; zero failures, skips or cancellations. |
| `npm run build -- --webpack` | PASS, compilation/TypeScript/prerender complete, 32/32 generated pages; dynamic admin/API and partial product detail routes reported. |
| `npm run build` | FAIL locally: Turbopack CSS worker creating a process/binding a port -> operation not permitted. An escalated retry produced the same error. This is not evidence of a source type/compile defect. |
| `npm audit --json` | Initial sandbox DNS failure; escalated registry query PASS, exit 0, zero known vulnerabilities across reported 450 dependencies. No packages were changed. This does not prove absence of undisclosed vulnerabilities. |
| Three-saved-image serialization experiment | PASS, actual client functions with mock fetch: ordered IDs only, no multipart files, original paths unchanged. |
| `git diff --check` | PASS for existing tracked changes; new report separately whitespace-checked because ordinary git diff excludes untracked files. |
| Remote database/storage writes or migrations | NOT RUN. |
| Fresh remote read-only schema/policy verification | NOT RUN; SQL artifacts reviewed only. |
| Authenticated/browser/responsive/hosted tests | NOT RUN in this audit; user-reported prior CRUD results are separately labeled. |

Build artifacts are ignored and are not the submission. A failed subsequent default build can replace parts of `.next`; rerun the verified Webpack command before starting a local production preview.

## 10. Prioritized completion sequence and approvals

| Order | Task | Owner/evidence gate |
| --- | --- | --- |
| 1 — P1 | Collect exact applied SQL and current read-only schema/history/policies; reconcile the difference on paper. | User supplies SQL Editor artifacts or authorizes an available read-only inspection route. Any later schema/history mutation requires separate approval. |
| 2 — P1 | Run the #108 ID-only primary-change capture, then separate replace/remove/refresh/conflict/recovery rehearsal. | User manual testing, or explicit permission for an agent to mutate the designated product/storage. Current prohibition remains in force. |
| 3 — P1 | Choose compatible hosted upload/response limits and private-image cache behavior; add focused regressions. | Application/config/test changes require approval. Recommended small fixes: enforce the selected size contract and no-store private delivery; keep UI design unchanged. |
| 4 — P1 | Correct stale current-facing docs and add honest evidence labels; retain historical reports as history. | Proposed documentation follow-up; this audit already records corrections without changing other files. |
| 5 — P1 | Rehearse production Auth configuration and full responsive/keyboard flows in a fresh test browser profile. | User checks hosted dashboard/domain; real Auth emails or record mutations require authorization. Use fictional checkout details; preserve existing browser data. |
| 6 — P1 | Rerun affected checks after approved fixes, then inspect full tracked/untracked staging scope and secrets exclusions. | Local checks allowed; commit/push/deploy only after explicit approval. |
| 7 — P2 | Durable retry/orphan tooling, abuse controls and future database-backed commerce. | Separate scope approval; do not expand before the CSC350 deadline merely to imitate a production shop. |

For November 30, prioritize a truthful academic-demo handoff with recorded rehearsal results and repeatable build instructions. Real payment, account-linked shopping data and live admin analytics remain explicitly outside the completed feature set; they are required scope decisions before representing SeoulGlow as a production commerce service.


## 11. Approved production-readiness follow-up

The user approved the focused application fixes in this follow-up: 4 MiB total upload requests with client preflight/413 feedback, 4 MiB newly processed images, and no-store image delivery. The user also closed the Next.js navigation investigation. Authentication guards, redirects, `instant = false`, dynamic rendering, database records, migrations and RLS policies were preserved. No remote reads or writes, migration execution, commit, push or deployment occurred in this follow-up.

### Implemented changes

- `lib/product-images.ts`, `admin-request.ts`, `admin-api.ts`, `admin-client.ts` and `server.ts` enforce the shared size contract. Client-side measurement includes the actual encoded multipart boundary, filenames and JSON; it sends exactly those measured bytes. The server independently counts streamed bytes, even without Content-Length. Oversized requests return 413; malformed multipart remains 400. New sanitized output cannot exceed 4 MiB per image. Existing remote files are not changed.
- The picker retains its layout, primary/replace/remove controls and five-image maximum; help/error text now explains the 4 MiB complete-save budget. Existing references do not re-upload bytes. Save a smaller batch, then add more images in a later save if necessary.
- Non-JSON hosting 413 responses produce clear size guidance without discarding the form selection. Other non-JSON failures produce uncertain-save guidance, without displaying raw hosting HTML or dispatching a false success event.
- Every image-proxy response, including 404/503, now sends private no-store/max-age=0/must-revalidate, Vary: Cookie and nosniff. The authorization flow remains anonymous active-image read followed by guarded admin fallback.
- **Optimizer cache gap addressed:** Next's image optimizer has an independent shared cache and does not forward authentication headers. Product cards, galleries/thumbnails and cart now bypass it for `/api/product-images/file/` URLs, matching the existing unoptimized admin images. `next.config.ts` allows optimization only for static `/products/**` and `/images/**` paths with no query string, preventing direct optimization requests for the Storage proxy. Local image optimization and existing page styling remain in place.
- The existing 26 MiB proxy clone allowance remains unchanged; it is not the upload acceptance limit. Application code bounds the request at 4 MiB. No Vercel beta opt-in or hosting setting was changed.
- Added [read-only reconciliation checklist](../../migration-reconciliation-checklist.md) and [supplemental SELECT queries](../../migration-reconciliation-readonly.sql). These are prepared artifacts, not remote execution results. Local migration and proposal hashes remain unchanged.
- README, professor guide and presentation guide now attribute the already-applied migration/basic live CRUD to the user and reflect the new upload contract/test count. Historical refactor/audit reports remain historical.

### Regression evidence

17 tests were added to `tests/product-images.test.mjs`; all original assertions remain. The mock now recreates row IDs and submitted sort positions, distinguishing row churn from file changes. The test compiler target now matches the repository's ES2017 target, allowing Error-subclass behavior to match the application compilation.

New coverage includes three saved Storage paths reordered without uploads/deletions; one-image replacement/removal cleanup; rollback preservation and postcommit cleanup warning; exact request-size boundary and missing-Content-Length overflow/cancellation; 413 versus malformed-body response; ID-only measured client uploads; preflight rejection including multipart overhead; non-JSON hosting errors; public/private/error cache headers and fresh authorization; optimizer path exclusion and direct rendered image URLs; processed-output size bound; immediate duplicate submission and busy controls; and selection preservation/conflict retry blocking.

These are local tests with mocked services and simulated React hooks. The fresh-request authorization test does not simulate a browser cache, and the SQL mock does not execute PostgreSQL or certify remote RLS. Product #108 was not mutated.

### Final local validation

| Check | Follow-up result |
| --- | --- |
| `npm run typecheck` | PASS, exit 0. |
| `npm run lint` | PASS, exit 0. |
| `node --test tests/product-images.test.mjs` | PASS, 33/33 tests. |
| `npm test` | PASS, 179/179; zero failures, skips or cancellations. |
| `npm run build -- --webpack` | PASS, compilation/TypeScript and 32/32 generated pages. |
| Diff/whitespace checks | PASS for tracked changes and each new/updated untracked file. |
| Migration/proposal SHA-256 | Unchanged from the reconciliation checklist. |
| Default Turbopack/performance investigation | Not repeated; the previously documented local worker permission limitation remains. |
| Authenticated browser, hosted upload and remote SQL verification | Pending; not claimed as passed. |

### Remaining completion gates

1. **User manual testing:** #108 primary/replacement/removal/refresh and two-editor conflict; below/above-limit upload feedback and recovery; private image fresh requests after logout or status change. Previously cached/downloaded images cannot be revoked by new headers. Verify actual browser behavior and hosted limits before declaring production readiness.
2. **Read-only migration evidence:** exact applied SQL, current function/policy/grant/bucket definitions and migration history; inspect existing Storage sizes. Files above the new 4 MiB processed cap are preserved and may exceed the host's response limit; choose a delivery solution only after inventory. No schema/history repair is part of this work.
3. **User manual hosted verification:** production environment values, Auth callback/recovery configuration, responsive/keyboard flows and live image delivery. Authenticated browser verification remains pending.
4. **Explicit approval still required:** any commit, push, deployment, remote data/storage mutation or migration/history/schema/RLS change. No approval is requested for the completed local fixes.
