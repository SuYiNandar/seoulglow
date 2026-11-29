# Combined release approval plan

> Historical record preserved from an earlier milestone. Its test counts, pending items, and execution instructions describe that milestone, not current authorization or deployment status. See the [documentation index](../../README.md) and [production release record](../../production-release-report.md). Do not replay database setup or migrations from this archive.

Prepared November 28, 2026. **The user subsequently approved this plan.** Repository creation/main push and production deployment are complete; see [actual release results](../../production-release-report.md). The steps below retain the original approval scope.

## Evidence and scope

[Schema/security comparison](../../security-schema-verification.md) reviewed all 32 supplied checks. No critical mismatch was identified in that scope. The RPC/trigger bodies match recovered SQL exactly; #108 path/order/version matches the E2E baseline. Broad anon/authenticated sequence privileges are an explicitly disclosed non-blocking conditional availability risk; full API reachability is not certified. Live product-write/private draft-image integration and hosted behavior remain unverified. Approval accepts these limitations for an app-only release, not as a claim they passed.

## Actions covered by the requested single approval

1. Inspect the authenticated Vercel dashboard/account and target project read-only. This is explicitly new account/project discovery, not a retry of the earlier failed product-write/browser test. The previous inspection was rejected by automatic approval review under the earlier no-repeated-browser-automation constraint; explicit user approval is requested to resolve that constraint. No bypass is authorized.
2. Confirm GitHub target existence and create **private SuYiNandar/seoulglow** if absent. Current authenticated owner is SuYiNandar; owned-repository listing lacks seoulglow and direct target lookup returns 404. Do not overwrite a different existing repository or change existing visibility.
3. Commit the reviewed application/configuration/tests/docs/assets and selected mock evidence listed in [the release manifest](release-file-manifest.txt), with title `Complete SeoulGlow application and production readiness preparation`. Review staged contents/diff and run staged diff checks immediately before committing. Preserve unrelated user work; do not reset or discard it.
4. Configure origin to `https://github.com/SuYiNandar/seoulglow.git` and push approved main normally. No force push or history rewrite.
5. Use existing **Vercel project seoulglow** in the approved signed-in personal account if appropriate, or create it if absent. If an existing project points at unrelated code/data or a different scope, stop for clarification rather than replace it. Import/connect the private repository and deploy main to production. Import/push can trigger deployment; this approval includes that consequence.
6. Configure Next.js/root, Node 24.x, install `npm ci`, build `npm run build -- --webpack`, framework output defaults and the three documented public app environment variables for the existing Supabase project. No service-role credential. Set NEXT_PUBLIC_SITE_URL to the actual assigned canonical production origin; do not assume seoulglow.vercel.app is available. Configure the corresponding necessary Supabase Auth Site URL/redirect entries, preserving unrelated existing entries. No schema, data, RLS or Storage permission changes.
7. Verify install/build/integration hooks do not run migrations or seeds. Run essential read-only hosted smoke checks: public catalog/detail/images, anonymous admin/API denial, cache headers, representative responsive/keyboard behavior, console/network errors, and authenticated reads if a usable user session is available. Do not create fixtures or modify existing products. Report the actual production URL and smoke results, including any remaining limitations.

## Publication exclusions

Raw Downloads verification TXT/JSON remain outside the repository. Raw live JSON journals/baselines/screenshots, browser profiles/auth state, local env variants, Supabase temporary secrets, build output, dependencies and diagnostic artifacts are excluded. Only mock evidence is included; historical report links to excluded live evidence are marked local-only. The manifest contains source SQL and prepared read-only queries, not raw database result exports. Do not run any SQL file as part of publication.

## Constraints retained

No SQL rerun, db push, migration replay/repair, schema/grant/policy change, product/storage mutation, test fixture, permanent database deletion, credential exposure or unrelated account/project change. No claim of live-write success. Any necessary fix beyond configuration or an unexpected account/ownership conflict must be reported before expanding scope.
