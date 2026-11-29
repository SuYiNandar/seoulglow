# SeoulGlow final deployment readiness

> Historical record preserved from an earlier milestone. Its test counts, pending items, and execution instructions describe that milestone, not current authorization or deployment status. See the [documentation index](../../README.md) and [production release record](../../production-release-report.md). Do not replay database setup or migrations from this archive.

Prepared November 28, 2026 (Asia/Bangkok). **Preparation complete within available evidence; production deployment is not yet certified.** No remote query, product/storage write, migration, history repair, commit, push or deployment was performed in Phase 4. The recovered SQL was read as evidence; instructions inside it to run/commit are not authorization to execute it.

## Production release update

The combined release was approved and executed: private GitHub repository created/main pushed, Vercel Hobby project created, production variables configured, and production deployment Ready at https://seoulglow-mu.vercel.app. Supabase auth URL settings were confirmed saved by the user. Read [the production release report](../../production-release-report.md) for actual smoke results, the outstanding Git auto-deploy connection and remaining unverified workflows. It supersedes the earlier pre-release/pending approval statements below. No migration/history/data changes occurred.

## Current release gate — completed remote evidence comparison

The supplied full 32-check JSON export has now been reviewed. See [the complete schema/security comparison](../../security-schema-verification.md), which supersedes earlier pending-evidence statements in this report. RPC and trigger bodies match the recovered SQL exactly; all reported integrity/Storage results are confirmed; #108 IDs, ordered paths, status and version match the E2E baseline. No critical mismatch was found within this scope. No SQL was rerun.

The missing image migration history row is separate from app-only deployment and does not require replay/repair to deploy. Broad anon/authenticated sequence privileges remain a disclosed, non-blocking hardening/conditional availability risk; no arbitrary sequence manipulation path appears in the supplied functions, but the full exposed API surface is not certified. No permission change is proposed.

Targets are private SuYiNandar/seoulglow, main, and Vercel project seoulglow using existing Supabase. GitHub account is verified; target is absent from owned repositories/direct lookup. Vercel existence/account could not be inspected because automatic approval review rejected browser inspection under the prior failed-browser-attempt constraint. Combined approval must explicitly authorize that dashboard inspection, creation if absent, reviewed commit/push, production deployment and necessary environment/auth redirect configuration. No raw database exports or private live evidence will be committed.

Earlier historical/pending sections below preserve the preparation record; this gate and the linked comparison describe current evidence. Unverified live-write/hosted behavior still applies. No final website URL exists until an approved deployment completes.

## 1. Completed functionality and validation

The completed validation baseline is **181 automated tests, 14 isolated browser scenarios and 10 axe scans with zero reported violations**, plus TypeScript, ESLint, Webpack production build, npm audit and diff checks passing. These are the preceding phase's results, confirmed by the user's Phase 4 handoff and [E2E report](../../final-e2e-testing-report.md), not fresh reruns in this documentation phase. Zero axe findings does not certify complete WCAG conformance.

Completed fixes include action-accurate wishlist accessible names, admin text contrast, a 4 MiB complete multipart-request cap with client preflight/server enforcement and 413 feedback, a 4 MiB processed-image cap, and private no-store image delivery outside Next's shared optimizer. Existing UI layout, guards, redirects and intentional `instant = false` remain preserved. The performance investigation is closed.

**Actual Supabase-backed functionality:** authentication, role checks, public active-product catalog, admin product/image persistence endpoints, Storage image delivery and database RPC integration. Live read-only evidence covers authentication/admin reads, public catalog/images and #108 image metadata. It does not prove a live write lifecycle.

**Simulated/browser-local functionality:** cart, wishlist, demo orders and reviews persist in browser storage; checkout is not a payment gateway or durable server-side order transaction. Admin dashboard/order/customer/review displays include simulated data. Do not present these as production commerce services. See README for storage and concurrency limits.

All 15 pre-existing products remained unchanged in the completed testing. No disposable fixture or remote Storage object was created. Failed attempts to connect usable visible authenticated automation were stopped; they were not repeated during Phase 4.

## 2. Migration verification and recovered SQL comparison

### Evidence provenance

The user recovered `seoulglow-product-image-migration-final-commit (1).sql` from Downloads as the final approved permanent migration prepared for November 26. Its byte-for-byte identity with SQL Editor execution history has **not** been independently verified. It was not copied into the automatic migrations directory or executed.

| Artifact | SHA-256 |
| --- | --- |
| Recovered approved SQL | `88ebdb6e551301599b808e2cf50965c1c7022447ed496c11c0ae5a76864f4394` |
| `supabase/migrations/20261119000100_product_image_management.sql` | `2a6426f3765434fbcafc49ffa2ea8b61e1cc061f5552b17813c00eaaa965068f` |
| `supabase/proposals/product-image-management.proposed.sql` | `cc070669c3ae9814bc378fb5945b4377b812217794bcee99aca3196d942c3b98` |

The recovered file's exact inner `$payload$` UTF-8 bytes hash to MD5 `5862056a3c616764950aae647b6ff26f`. Its expected RPC comment is `SeoulGlow reviewed image migration payload md5=5862056a3c616764950aae647b6ff26f`. The proposal's payload MD5 is `4ca67fb9807463fdddad115172e3441b`; therefore its marker is different. A matching comment is supporting evidence only: compare current definitions and privileges as well.

| Area | Original local migration | Recovered approved SQL |
| --- | --- | --- |
| Installation safeguards | Direct additive statements | Transaction, timeouts, advisory/table locks, partial-install guard and payload marker |
| Data preservation checks | No complete pre/post row snapshot | Temporary snapshot compares every existing product/image row excluding added columns before commit |
| Image version | Integer default 0, not null | Also nonnegative check; trigger increments both parents on image reassignment |
| RPC input checks | Weaker SQL-null/object/status validation | Explicit array/object/status validation before changes |
| Function security | Invoker, empty search path; RPC restricted to authenticated | Same design; trigger-function EXECUTE also revoked from PUBLIC/anon/authenticated |
| New-column grants | Write grants | Also explicit authenticated product-version/create-key SELECT and anon/authenticated image-path SELECT |
| Storage policy references | Unqualified outer `name` | Explicit `storage.objects.name` for reference checks |
| Bucket | Private WebP, 5 MiB; conflict does nothing | Same insertion, plus exact postflight bucket assertion |

Compared with the reviewed proposal, the recovered file adds table locking and full preservation snapshots/postflight assertions, the new-column SELECT grants, qualified Storage references, profile-role write/inbound-image-FK/DELETE/sequence privilege preconditions, and preserves existing anonymous `is_admin()` execution instead of rejecting it. It does **not** redefine or change that helper's ACL. Anonymous helper execution is not equivalent to granting admin identity; the actual helper body and profile policies still require inspection.

The RPC deletes/reinserts image rows transactionally. Retained storage paths should be preserved; image row IDs can change. A later live test must compare paths separately from row IDs.

### Historical results supplied by the user

| November 26 checkpoint | Products | Images | Reported result |
| --- | ---: | ---: | --- |
| Dry run | 14 | 7 | `DRY RUN PASS` |
| Rollback verification | 14 | 7 | bucket, image_version and RPC absent |
| Permanent precommit | 14 | 7 | `PRECOMMIT CHECKS PASS` |
| Post-commit | 14 | 7 | private bucket, image_version and RPC present; 4 Storage policies |

These are user-supplied historical results, not newly executed queries. They precede creation of #108, so 14 historical products versus 15 in later read-only testing is not evidence of loss. Precommit output alone does not establish commit success; the separately reported post-commit result supports installation at that time. Counts and presence booleans do not establish current full schema equivalence.

### Read-only verification prepared; current remote comparison pending

A [single-result JSON consolidation](../../final-migration-verification-consolidated.sql) now preserves all 32 checks, with a separate [optional history query](../../final-migration-history-optional.sql); these are the preferred SQL Editor executions. Neither was remotely executed.

The verification file has now been statically reviewed: all 32 active statements are read-only SELECT/WITH queries, with no application function calls or sequence advancement. No authorized remote SQL connection is available. See [exact SQL Editor execution instructions and expected values](../../migration-verification-execution-guide.md).

Use [final read-only verification SQL](../../final-migration-verification-readonly.sql), sections A–G, and the [existing verification queries](../../../supabase/proposals/product-image-management.verify.sql). The new script inspects history discovery, columns/types/defaults/constraints/indexes, all RPC/helper overloads and ACLs, trigger definitions/enabled state, grants and sequences, all relevant RLS/Storage policies, private bucket settings, product/image integrity, missing object references, and metadata sizes above **4,194,304 bytes** or unknown. No RPC call, nextval, DDL/DML or cleanup is included. Run dependent sections only after confirming required objects exist. Metadata visibility requires an authorized inspection role; empty/inaccessible results are not proof of absence.

**Needed from the user:** exported query results from the correct remote project, including the discovered migration history rows/statements if available, full function/trigger/policy definitions, effective grants, bucket configuration, integrity and size inventory. No credentials are needed. SQL Editor execution export would additionally establish whether the recovered file exactly matches what ran. No privileged SQL connector/connection is available to the agent; public app credentials cannot establish this catalog evidence.

A missing history row after manual SQL Editor execution must not trigger replay or repair. Keep the existing migration/proposal unchanged pending an evidence-based reconciliation plan and separate approval. Do not run migration scripts against the existing project. Preserve the recovered source file privately until an approved evidence archive is chosen.

## 3. GitHub readiness

The repository has one commit, 17 tracked files and no configured origin. Eight tracked files are modified; most application source, tests, assets, Supabase files and documentation are untracked. A plain `git diff` therefore does not represent the complete application. Publishing only tracked changes would omit required code.

Include reviewed `app`, `components`, `context`, `data`, `lib`, `public`, `tests`, root configuration/proxy, package files, `.env.example`, README and relevant docs/Supabase SQL. Keep package.json and package-lock.json together. Root dependency declarations match the lockfile; `npm ls --depth=0 --json` reports no dependency problems. A fresh-clone `npm ci` has not been repeated in Phase 4.

`.gitignore` now also excludes common browser auth-state/profile paths, Playwright output, and HAR/ZIP/log evidence files. Existing environment, Supabase temporary state, node_modules, .next and Vercel state exclusions remain. `.env.example` remains includable. This is a Git safety adjustment, not application behavior change.

Secret inspection found local ignored env backups and ignored Supabase local-runtime secret material; none is tracked. No detected credential/session token/private key was found in the inspected publishable source/evidence or the single Git commit. This is a pattern-based check, not a guarantee. `.env.example` uses public local-demo configuration; never substitute a service-role key. Synthetic passwords in unit tests are test inputs. No browser cookie database/auth-state export was found inside the repository. Do not publish local Chrome profiles or copy credentials from chat.

The evidence folder contains 53 PNGs, eight JSON files and one log (about 12 MiB). Some JSON/live screenshots contain non-public product metadata and Storage paths even without tokens. Keep raw live baselines/journals/logs and redundant diagnostic screenshots local by default; select and sanitize only necessary evidence before publishing. Review report links when excluding local evidence. Do not stage all docs/evidence indiscriminately.

README now points to this report and distinguishes the external browser tooling from an integrated CI suite. Older reports and scripts are historical evidence. In particular, older `verify-live-catalog.mjs`/`verify-supabase-readonly.mjs` assume seven active products; the later observed catalog has eight. Do not use those assumptions as a current deployment gate.

### Recommended commit plan (not executed)

1. Review and include the complete application, configuration, static assets, unit tests and matching package/lock files as a coherent baseline, including approved readiness/accessibility fixes.
2. Include README, readiness reports, prepared read-only SQL, existing migrations/proposals and relevant Supabase configuration. Clearly retain historical versus current evidence labels; do not replace migration SQL with the recovered file.
3. Include reviewed E2E tooling and a deliberately selected, sanitized evidence set. The external Playwright/axe setup is documented, not part of npm test or CI. Live-write runners are manual tools and must not run during build/deploy.

Before any commit: inspect the complete staged file list, rescan staged content for secrets, run `git diff --cached --check`, and confirm required untracked application files were included. Avoid `git add .`. Repository owner/name/visibility and evidence publication choices remain user decisions. No staging, commit, remote creation or push was performed here.

## 4. Vercel requirements

| Setting | Prepared value/action |
| --- | --- |
| Framework/root | Next.js / repository root |
| Install command | `npm ci` |
| Build command override | `npm run build -- --webpack` (matches validated build) |
| Output directory | Framework default; no static export |
| Node.js | Select 24.x explicitly to match the tested Node 24 environment |
| Runtime | Node.js for server routes and Sharp; do not convert to Edge |
| Environment scopes | Set required values separately for Production and intended Preview; redeploy after changes |

The dashboard can override the build command; no vercel.json is necessary for this prepared setup. Node version defaults can change, so select 24.x rather than relying on the platform default. [Vercel build configuration](https://vercel.com/docs/builds/configure-a-build), [Node version selection](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).

Required variable names (values intentionally omitted):

- `NEXT_PUBLIC_SUPABASE_URL`: intended Supabase HTTPS project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: intended public anon/publishable credential supported by the existing app; never service-role or a database connection string.
- `NEXT_PUBLIC_SITE_URL`: exact canonical HTTPS application origin for the deployment environment.

These NEXT_PUBLIC values enter the client build; use environment-specific values and rebuild when changing them. No service-role key is required. [Vercel environment variables](https://vercel.com/docs/environment-variables), [framework environment variables](https://vercel.com/docs/environment-variables/framework-environment-variables).

### Auth configuration

Set Supabase Auth Site URL to the approved production origin. Review redirect allowlist against actual application-generated URLs: `https://<approved-host>/auth/callback?next=/` for signup and `https://<approved-host>/auth/callback?next=/reset-password` for password recovery. `/auth/callback` exchanges the code and validates the internal destination. If custom email templates use `/auth/confirm`, review their token/type/next URL against that implemented route as well. Do not change templates blindly or put tokens in reports.

Prefer exact production redirect URLs. For previews, use a stable approved preview origin or tightly scoped project/team patterns, not a blanket allowance for every vercel.app host. Preview `NEXT_PUBLIC_SITE_URL` must point to that preview when testing its auth flow. These dashboard settings have not been inspected or changed. [Supabase redirect configuration](https://supabase.com/docs/guides/auth/redirect-urls).

### Uploads and private images

The complete upload request, including multipart overhead, must stay within 4 MiB; five large files may require successive saves using retained references. The 26 MiB proxy clone allowance in next.config.ts does not supersede this application limit. Newly processed files are capped at 4 MiB. Keep private images unoptimized and all image-proxy success/error responses no-store; do not introduce a shared CDN/optimizer cache.

Vercel's default 4.5 MB request limit exceeds the application's 4 MiB complete-body cap. Its optional 20 MiB request-body beta is unnecessary for this contract and is not proposed. Response-size constraints are separate: historical bucket objects up to 5 MiB may exceed hosted response limits. Read-only object-size inventory and hosted delivery verification remain necessary; do not silently re-encode/delete existing files. [Request body beta and default limit](https://vercel.com/changelog/vercel-functions-now-support-request-bodies-up-to-20mib), [response payload limit](https://vercel.com/docs/errors/function_response_payload_too_large).

### Migration automation check

Inspected package scripts use `next build` and have no custom install/prebuild/postbuild migration hooks. No repository GitHub workflow, vercel.json migration hook or Supabase CLI dependency was found. Supabase local seed configuration applies to explicit CLI use; npm build does not invoke it. Thus the inspected source build path does not run migrations.

The actual Vercel dashboard, external integrations and organization hooks were not accessible. Before deployment, confirm install/build commands are exactly the above and that no external migration/seed/repair job is attached. Do not use `supabase db push`, reset, seed or repair in deployment commands. Importing a Git repository or pushing a connected branch can trigger deployment, so wait for approval before either action.

## 5. Security findings

No new publishable-secret exposure was detected. Local ignored credentials remain private and must remain excluded. Auth guards/RLS are preserved; current remote RLS/helper/Storage definitions still need evidence. No-store behavior was exercised against mocks; live public image delivery passed earlier, but private draft-image authorization and production CDN behavior are not certified. Existing public active images are intentionally publicly readable through their policies; previously downloaded data cannot be revoked.

Read-only SQL results and screenshots should be treated as project-private until reviewed. Retain only necessary product/path information, no auth headers, cookies, password values, tokens or connection strings. The phase made no policy, bucket, helper, schema or data changes.

## 6. Remaining deployment blockers

1. Current remote schema/history/grant/policy/bucket/integrity/size evidence is missing. The recovered approved SQL is materially different from the original migration; historical success does not resolve present equivalence or history alignment.
2. The live Supabase write lifecycle, private draft-image authorization, non-admin live denial and safe Storage cleanup have not been established. Browser automation limitations blocked those tests; no fixture was created. A later approved reliable browser/manual isolated fixture test is required to claim live integration completion.
3. GitHub owner/visibility, complete source inclusion and private evidence publication decisions remain unresolved. No origin is configured.
4. Production hostname, Vercel environment/runtime/build settings, Supabase redirect settings and absence of external migration hooks are unverified.
5. Production-hosted upload/proxy response limits, no-store/CDN behavior and auth smoke tests require an approved deployment rehearsal. Objects above the new cap require a decision based on inventory; their existence is not yet established.

Browser-local checkout/orders/reviews and simulated admin sections are disclosed scope limitations, not verified production commerce functionality. Decide whether that scope meets the intended submission before marketing the app as a full store.

## 7. Live integration tests still unverified

Create/persist/update, single/multiple real uploads, Make primary and retained-path preservation, replacement/removal/refresh, draft↔active synchronization, retirement/storefront removal and authorized fixture-only object cleanup all passed only in isolated workflows where reported. They have not passed as a real Supabase write lifecycle. Live customer denial, private draft-image admin/anonymous/customer authorization and real upload enforcement also remain unverified. The existing browser report's latest follow-up governs results; early sections describe pre-fix findings.

No additional fixture is authorized in Phase 4. Future testing needs a separate approved strategy that guarantees isolation, records ID/paths, uses draft except visibility checks, retires rather than permanently deletes, and removes only fixture-owned unreferenced objects through authorized application flows. Do not use #108 or existing products.

## 8. Exact deployment sequence after approvals

These are instructions, not actions already taken. Replace placeholders with user-approved names/URLs; do not execute placeholder commands.

1. Obtain the remote read-only results and compare them with the recovered approved SQL. Document mismatches. Stop for a separately reviewed reconciliation plan if needed; do not repair history or replay migrations to unblock deployment.
2. Resolve live-test and scope limitations or explicitly accept the documented residual risk. Choose GitHub owner/repository visibility and the sanitized evidence set. Inspect all required source/untracked files before approving a commit.
3. Immediately before submission, run:

   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build -- --webpack
   npm audit
   git diff --check
   ```

   Run relevant isolated browser regressions using the documented external tooling if application changes occurred. Do not run a live-write runner. In a clean reviewed checkout use `npm ci` first; never copy local env/auth state into it.
4. After explicit commit approval, stage the reviewed allowlist, inspect staged content and run `git diff --cached --check`; then create the approved commit(s). After separate push approval, configure the approved remote and push the approved branch. Account for any connected auto-deploy before pushing.
5. After explicit deployment approval, import the approved GitHub repository into Vercel, select Next.js/root/Node 24.x, set `npm ci` and `npm run build -- --webpack`, configure environment scopes, and verify no migration hook exists. A preview connected to the existing Supabase project still touches real data; smoke checks must remain read-only.
6. Configure approved Supabase Site URL/redirect allowlist for the chosen host. Deploy the approved revision, then inspect build/runtime logs without exporting credentials. Do not infer hosted success from a local build.
7. Run the read-only hosted smoke checklist below. Promote production only after results and remaining risks are reviewed. If deployment fails, inspect logs/configuration before proposing minimal fixes. Do not change schema/data as a deployment workaround.

### Production smoke checklist

- Canonical HTTPS origin loads Shop and active product details; images load at desktop/tablet/mobile sizes without horizontal overflow.
- Anonymous `/admin/products` redirects to login; admin APIs deny anonymous reads. User signs in directly in browser for admin read checks and a separate existing customer session for 403 checks; no account changes.
- Verify email signup/recovery callbacks only with an approved test-account strategy; do not send unintended emails during read-only checks. Validate configured URL shapes before testing.
- Inspect protected-page/API and image success/error headers for no-store and Vary Cookie where applicable; confirm private proxy paths cannot enter `/_next/image` shared optimization. A real private draft image needs a separately approved fixture, not mutation of existing products.
- Verify visible labels and action names, Tab/Shift+Tab focus, keyboard activation, gallery controls and zoom/reflow. Record console errors and failed network requests without capturing auth secrets.
- Confirm product counts/IDs and image paths against the approved read-only baseline; no create/update/retire/upload requests during Phase 4.
- Hosted 413 validation and multi-image saves require later isolated write-test approval; local/mock success does not prove platform behavior. Inspect above-cap object inventory first.

## 9. Required user decisions and approvals

Read-only inspection and local documentation/Git-safety preparation are already authorized. Needed evidence is the read-only SQL export, not credentials. Needed decisions are repository owner/visibility, publication evidence, hostname/environment configuration, scope acceptance and whether to resume a reliable isolated live test later.

Commit, push, GitHub repository creation/publication, deployment/import/promotion and external configuration changes require explicit approval. Any migration reconciliation/schema/history action requires its own concrete reviewed plan and approval; none is requested or executed in this phase.

## 10. Recommended submission order

Collect current schema evidence → resolve or explicitly document migration/live-test gaps → review complete source and sanitized evidence → run final validation → approve commit → approve push → approve configured preview deployment → perform hosted read-only smoke tests → review results and approve production promotion/submission. Preserve historical reports as evidence; use this report for current readiness and outstanding blockers.
