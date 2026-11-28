# SeoulGlow production release

Date: November 28, 2026 (Asia/Bangkok). Production is **Ready**; essential read-only smoke checks passed.

- Private repository: https://github.com/SuYiNandar/seoulglow
- Branch: main
- Application release commit: `558de6f` — Complete SeoulGlow application and production readiness preparation
- Production website: https://seoulglow-mu.vercel.app
- Vercel project: https://vercel.com/room-stay/seoulglow
- Successful deployment: `dpl_RAs3fD8E5nuiMLQD8KUjfCE5wfNk`
- Deployment inspection: https://vercel.com/room-stay/seoulglow/RAs3fD8E5nuiMLQD8KUjfCE5wfNk

## Release execution

The user approved repository/project creation, commit, main push, secure production configuration, deployment and read-only smoke testing. The GitHub repository was created with Private selected and pushed successfully. All 287 reviewed repository files were included; 278 files differed from the initial skeleton commit. The staged secret/path scan and diff check passed. Raw Downloads database verification exports, private live test evidence, browser authentication state, real env files and Supabase temporary secrets were excluded.

Vercel CLI 68.0.0 was obtained from npm outside the project; project dependencies and lockfile were unchanged. The user authorized the CLI through Vercel's device flow. The project was created in the existing room-stay / RoomStay **Hobby** workspace. No paid service, upgrade or Pro trial was purchased or enabled. Default basic build machine: 2 vCPU / 8 GiB.

Project settings: Next.js, Node 24.x, install `npm ci`, build `npm run build -- --webpack`, framework output defaults. All three production public application variables were passed securely through stdin with values suppressed. Vercel requires NEXT_PUBLIC variables to use Config rather than Secret type; the Supabase anon/public key remains intentionally client-public, not a service-role key. NEXT_PUBLIC_SITE_URL is the actual canonical production origin above.

The deployment used an isolated export of committed source. Root-only upload exclusions omitted documentation/tests/scripts/migration files and env/auth state. The first deployment failed because an unanchored supabase/ exclusion also removed lib/supabase. The exclusion was corrected to /supabase/; the second build completed. No application-source workaround or auth change was introduced. Cloud npm ci completed with zero reported vulnerabilities, and the Webpack production build succeeded.

Supabase Auth Site URL and the exact signup/recovery callback redirects for the production origin were saved by the user after a dashboard handoff; existing redirects were preserved, per the user's confirmation. This is user-confirmed configuration, not an agent-inspected management API response or a completed email-flow test.

## Production smoke results

HTTP checks ran at approximately 21:00 Asia/Bangkok, followed by browser checks through 21:02. Only GET/HEAD requests were permitted by the browser route guard; no login credentials, product mutations, uploads or fixtures were sent.

| Check | Result |
| --- | --- |
| Home, Shop, #108 detail, login, cart, checkout, wishlist | HTTP 200 |
| Live catalog | HTTP 200, eight active IDs 101–108, no-store |
| Anonymous admin products/session APIs | HTTP 401, private no-store, Vary Cookie |
| Anonymous admin page | Initial HTTP 200 carries NEXT_REDIRECT data; real browser successfully navigates to /login. No guard change. |
| Three existing #108 images | HTTP 200 WebP; 30,202 / 33,988 / 27,532 bytes; private no-store and Vary Cookie |
| Invalid image path | HTTP 404, private no-store and Vary Cookie |
| Shared optimizer request for Storage image | HTTP 400, denied |
| Shop desktop/tablet/mobile | 1440×900, 768×1024, 375×812; all eight product images loaded after scrolling; no horizontal overflow |
| Product detail and keyboard | Live heading rendered; Tab reached interactive content |
| Browser runtime | Six browser checks passed; no captured console/page errors or failed requests |
| Vercel runtime errors | Read-only error/fatal log query for the successful deployment returned no log records in the queried 15-minute window |

The initial HTTP harness expected an immediate 307 admin redirect and recorded that one assertion as failed (15 other direct HTTP assertions passed). The real production browser confirmed the login redirect. Next's installed redirect guide documents client navigation in streaming contexts; an initial 200 alone does not establish unauthorized admin access. This was an assertion correction, not an application fix or a repeated performance investigation.

Full-page images below the viewport initially showed unloaded lazy placeholders in screenshots. Scrolling each image into view confirmed all eight images load at each viewport, and screenshots were refreshed. No source/UI change was needed.

Local-only evidence (not committed): `/private/tmp/seoulglow-production-smoke-results.json`, `/private/tmp/seoulglow-production-browser-results.json` and `/private/tmp/seoulglow-production-evidence/` containing desktop/tablet/mobile Shop and mobile product-detail screenshots. Raw database exports remain in Downloads and were never copied into Git.

## Git integration status

Production was deployed successfully through the CLI from the approved commit. The automatic Vercel→GitHub repository connection remains pending at this report snapshot: the CLI rejects connection with an access error, while metadata search reports the Vercel App unavailable. The user confirmed preserving Only select repositories/RoomStay and adding seoulglow. A final dashboard connection handoff is pending; do not interpret the current successful CLI deployment as proof that future Git pushes auto-deploy. Do not broaden access to all repositories or alter RoomStay to work around this.

## Preserved constraints and limitations

No database SQL was rerun, migration replay/repair/db push/seed executed, schema or RLS changed, product/storage data modified, fixture created or credentials exposed. Missing migration history remains separate from this app-only deployment. The 32 supplied verification checks and residual sequence-privilege assessment are documented in security-schema-verification.md.

Authenticated production admin/customer reads, private draft-image authorization, email signup/recovery execution, live image/product write lifecycle and hosted upload-size enforcement are **not certified** by these anonymous read-only smoke tests. Earlier mocked workflows remain labelled as mocks. Browser-local cart/orders/reviews and simulated admin sections remain the disclosed project scope. No claim of full commerce/payment readiness is made.

The preceding 181 unit tests, 14 isolated browser scenarios, 10 axe scans, TypeScript, ESLint and audit baseline were not needlessly repeated during deployment. No application source changed after that baseline. A clean hosted npm ci/Webpack build and new production smoke tests provided deployment-specific validation.
