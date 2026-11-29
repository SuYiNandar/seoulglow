# SeoulGlow final browser and end-to-end verification

> Reading order: use the [current completion matrix](#current-completion-matrix) for the latest local baseline (181 automated tests, 14 isolated browser scenarios and 10 axe scans). Earlier sections preserve the initial 179-test baseline and findings before follow-up fixes. See the [production release record](production-release-report.md) for hosted read-only smoke checks; live product/image writes remain unverified.

Date: November 28, 2026 (Asia/Bangkok). CSC350 deadline: November 30, 2026.

**Approved follow-up:** the accessibility fixes have now been implemented. The original sections below describe the initial audit and are superseded by the final approved-follow-up section for current results. Live testing uses only the one journaled fixture; #108 and all pre-existing products remain protected.

**Publication note:** raw live JSON/screenshot evidence remains local and is excluded from the proposed release. Links to that evidence are local audit references, not published artifacts. The approved release manifest includes only selected mock evidence. See [remote schema comparison](security-schema-verification.md) for the supplied database snapshot assessment.

**Production follow-up:** the approved app is now deployed. See [production release report](production-release-report.md) for the successful hosted build, six anonymous browser checks, HTTP/cache/access smoke tests and their limits. This does not certify the unperformed live write lifecycle.

## Initial audit outcome (before approved fixes/live fixture)

**Functional browser checks passed in the tested scope; accessibility findings and live-write verification remain open.** The original 179 automated tests, TypeScript, ESLint, Webpack production build and npm audit passed. This report does not certify deployment or a live Supabase product-write lifecycle.

- **Live, read-only:** actual local production application connected to the existing Supabase project. Anonymous access protection, public catalog/images, direct anonymous database reads, responsive storefront pages and gallery keyboard behavior were exercised. The user signed in once through a fresh Chrome window; authenticated admin page and product reads passed. No credentials were requested, exported or recorded.
- **Isolated browser integration:** actual Chrome UI, application authentication guards, API routes, multipart parsing and Sharp image processing, against an in-memory Supabase HTTP double. Thirteen functional scenarios passed. This exercises the browser-to-application flow; it does **not** execute PostgreSQL functions, real Storage policies, RLS, triggers or transaction locks.
- **Accessibility:** axe identified a wishlist visible-label/accessibility-name mismatch on actual live product pages and insufficient contrast in the unchanged admin UI rendered against fixtures. These remain unfixed and prevent claiming accessibility conformance.

No application source, existing tests, UI, authentication, authorization, RLS or migration was changed in this phase. Added files are test infrastructure, screenshots/evidence and this report. No remote products, image metadata or Storage files were mutated, including #108. No migration, repair, commit, push or deployment occurred. Normal user-initiated sign-in was the only live authentication action.

The Next.js Instant Navigation investigation remains closed. Existing `instant = false`, guards, redirects and dynamic rendering were preserved; no new Suspense or authentication caching was introduced.

## Infrastructure and isolation

The repository initially had Node test-runner suites and two older read-only verification scripts, but no installed Playwright/browser suite. Those older scripts assume exactly seven active products; they were inspected but not used unchanged because the current live catalog contains eight active products, including #108.

Playwright 1.65.1 and axe 4.14.1 were installed **outside the repository** in `/private/tmp/seoulglow-e2e-tools`. Existing Google Chrome was used; no project dependencies, package scripts or lockfiles were changed. Node was 24.19.0 and Next.js 16.4.6. [Run metadata and application source hashes](e2e-evidence/run-metadata.json) anchor the evidence.

New repeatable scripts:

- [Isolated browser runner](../scripts/e2e/run-browser-verification.mjs): copies application inputs to a temporary directory, excludes real env files/Git/browser state, builds with dummy local Supabase configuration, and starts a separate app on localhost:3111. Fixture products use IDs 910000 and above; they are unrelated to live IDs. Mock uploads/records live only in memory and are discarded on shutdown.
- [Fixture provider](../scripts/e2e/fixture-service.mjs): implements test-only Auth, profile/product reads, image-save RPC and Storage behavior over local HTTP. Fixture users sign in through the normal form; application guards are not skipped or patched to accept arbitrary users. The temporary copy adds origin diagnostics only, without changing the guard decision. Provider behavior is a test double, not a substitute for a database-policy test.
- [Live read-only runner](../scripts/e2e/run-live-readonly.mjs): uses the existing build on localhost:3110. Its browser context blocks product mutation requests. Scripted live data operations are GETs. `--login` opens a fresh headed browser and waits for the user; there is no password argument or saved authentication state. The browser was closed after collecting the authorized reads.

Commands for an intentional future run:

```bash
# External tooling; project dependencies stay unchanged.
npm install --prefix /private/tmp/seoulglow-e2e-tools \
  --no-package-lock --no-audit --no-fund playwright @axe-core/playwright

# Real application flow against mock services only.
node scripts/e2e/run-browser-verification.mjs

# After building, start the real local preview in another terminal.
npm run start -- --hostname 127.0.0.1 --port 3110
node --env-file=.env.local scripts/e2e/run-live-readonly.mjs

# Only when the user is available to sign in through Chrome:
node --env-file=.env.local scripts/e2e/run-live-readonly.mjs --login
```

Use the documented **localhost** URL in Chrome. The first isolated run used the 127.0.0.1 alias and received `403 Invalid request origin` on login. Switching the browser to localhost allowed the unchanged form/guard to succeed. This is retained as a local-origin operational finding, not a reason to weaken origin validation. Verify the intended canonical HTTPS origin during deployment rehearsal.

## Test results by requested area

| Requested area | Result and evidence boundary |
| --- | --- |
| Admin authentication/authorization | **Live PASS:** user sign-in, protected admin page, admin session and product GET. **Mock PASS:** normal fixture customer sign-in then page denial and GET/POST/PATCH 403; fixture admin sign-in allowed. No live customer credentials were requested. |
| Make primary | **Mock browser PASS:** third of three saved images became primary through the radio control; returned order was C/A/B. No file upload occurred. |
| Storage path preservation | **Mock browser PASS:** complete ordered path set preserved; submitted RPC entries contained saved IDs only. **Live read-only PASS:** #108 has three image rows, and ordered direct-database paths agreed with the authenticated app response. No live reorder was performed, so its path-preservation lifecycle is not certified. |
| Replacement/removal | **Mock browser PASS:** exactly one replacement path changed, retained paths stayed stable; removal promoted the next image. Only unreferenced replaced/removed objects were deleted in the mock. Live cleanup/RLS remains untested. |
| Refresh persistence | **Mock browser PASS:** actual reload/editor reopening retained image order; subsequent replacement/removal data remained after reload. Live reads observe current persisted data but do not establish a live write/refresh test. |
| Product CRUD | **Mock browser PASS:** created a new draft with an image, read it through the admin route, changed name and price, and retired it. Price 123.45/234.56 THB mapped to 12345/23456 satang. Live create/update was not attempted. |
| Draft/active transitions | **Mock browser PASS:** draft → active → draft changed public catalog and fresh image access; hidden product details displayed Product unavailable after reload. |
| Retirement | **Mock browser PASS:** confirmation dialog retired the new fixture, preserving identity and image records; public catalog excluded it and Edit was disabled. No real product was retired. |
| Storefront synchronization | **Mock browser PASS:** activated product appeared in Shop and opened its detail page; draft/retired product disappeared from new reads. The test does not claim real-time updates to an already-idle tab. **Live PASS:** current public catalog and all advertised active images returned successfully. |
| Unauthorized access | **Live PASS:** anonymous browser reached login and admin GET APIs returned 401. **Mock PASS:** anonymous GET/POST/PATCH 401 and customer GET/POST/PATCH 403. No authenticated live mutation request was sent. |
| Private images/cache | **Mock browser PASS:** draft image 404 anonymously/200 as admin, no-store headers on both, optimizer request 400; active→draft revoked fresh anonymous access. **Live NOT EXERCISED:** no existing non-active product with a Storage-backed image was available. An optional branch in the live runner records this explicitly; its combined admin-read PASS must not be interpreted as private-image verification. |
| Upload size | **Mock browser PASS:** file over 4 MiB rejected in picker; file exactly 4 MiB caused multipart-overhead preflight rejection with zero POSTs, selection retained; direct oversized admin request returned 413. Small valid WebP upload passed through actual Sharp. Hosted Vercel rejection behavior was not tested. |
| Responsive layouts | **Live PASS:** home/shop/product detail/login/empty checkout at 1440, 768, 390 and 375px, 20 page-width combinations. **Mock PASS:** home/shop/detail/admin at the same widths, 16 combinations. No document-level horizontal overflow; desktop admin table retains its intended internal horizontal scrolling. |
| Keyboard/accessibility | **Live PASS:** gallery ArrowRight changes selection and focus; Home returns to first image. **Mock PASS:** Enter opens editor, modal contains in-document focus, Space changes primary, Escape closes and restores Edit focus. **Axe findings remain:** wishlist name mismatch and admin contrast. No screen-reader or full WCAG conformance claim. |
| Console/network | Final public run: zero browser console errors, HTTP errors and failed requests. Final mock run: zero console/HTTP errors; 12 `net::ERR_ABORTED` cancellations during navigation/prefetch, no other network failure type. Intentional 401/403/404/400/413 checks through the request client are expected test assertions, not unexpected UI failures. |

## Supporting evidence

Machine-readable evidence:

- [Final isolated results](e2e-evidence/mock-results.json): 13/13 functional scenarios, 16 responsive measurements, eight accessibility scans and keyboard focus sequence. The runner exits **1** because accessibility violations remain; do not describe the whole E2E audit as green.
- [Final live public results](e2e-evidence/live-public-final-results.json): 24/24 functional/read-only checks, 20 responsive measurements and ten accessibility scans after waiting for streamed content and images.
- [Live authenticated results](e2e-evidence/live-results.json): successful user login, 15 admin products, read-only #108 snapshot, and explicit absence of a usable live private-image fixture. Its earlier public scans are superseded by the final public run because initial screenshots could capture the streamed loading shell.
- [Run metadata](e2e-evidence/run-metadata.json): versions, source hashes and ordered #108 snapshot agreement. [Mock build/server log](e2e-evidence/mock-server.log) contains only the local fixture run and origin diagnostics, not real credentials.

Representative screenshots (all paths are local evidence):

| Evidence | Screenshot |
| --- | --- |
| Live admin after the user's sign-in; read-only | [Authenticated admin](e2e-evidence/live-authenticated-admin-readonly.png) |
| Live anonymous admin redirect | [Login](e2e-evidence/live-anonymous-admin-login.png) |
| Loaded live shop at tablet width, including #108 | [768px shop](e2e-evidence/live-shop-tablet.png) |
| Loaded live product detail at mobile width | [390px detail](e2e-evidence/live-detail-mobile.png) |
| Live desktop home | [1440px home](e2e-evidence/live-home-desktop.png) |
| Mock saved-image order after refresh | [Reopened editor](e2e-evidence/mock-reordered-editor-refresh.png) |
| Mock upload-size feedback and retained editor | [Oversize feedback](e2e-evidence/mock-oversize-feedback.png) |
| Mock retired fixture | [Retirement](e2e-evidence/mock-retired-product.png) |
| Mock keyboard primary selection | [Keyboard dialog](e2e-evidence/mock-keyboard-dialog.png) |
| Mock mobile admin layout | [390px admin](e2e-evidence/mock-admin-mobile.png) |

The final screenshot helpers scroll public pages to load lazy images before full-page capture. Representative loaded screenshots were visually inspected. Fifty PNG files are retained, including initial diagnostic evidence; the final mock/live JSON manifests identify the current screenshots. Initial artifacts are not evidence of final passes.

## Reproducible findings and proposed minimal fixes

### A. Wishlist visible label does not match accessible name — P1 accessibility

Reproduced by axe (`label-content-name-mismatch`, serious) on the fully loaded live product detail at desktop and mobile widths, and on fixture product details. The visible text is **Add to Wishlist**, but `components/WishlistButton.tsx` sets `aria-label` to **Add [product name] to wishlist**; the inserted product name breaks the visible phrase. The corresponding remove state should be reviewed too.

Proposed minimal fix, **not applied**: preserve the visible wording/design and make the accessible name start with the full visible label, for example `Add to Wishlist: [product name]` and `Remove from Wishlist: [product name]`. Add a focused regression and rerun the relevant browser/axe checks. No redesign or auth change is needed.

### B. Admin text contrast — P1 accessibility

The fixture admin product screen has one axe `color-contrast` rule violation with 18 affected nodes on desktop and 17 on mobile. These are occurrences, not 35 distinct design defects. Examples from the rendered unchanged source:

- `#95817e` on `#2b2226`: 4.20:1 for 10px text.
- `#8f7d79` on `#2b2226`: 3.95:1 for 11px text.
- `#9c8b85` on `#fbf7f4`: 3.05:1 for 12px text.
- `#a66076` on `#f6f0ec`: 4.08:1 for 11px text.
- `#8a7872` on `#fffdfb`: 4.13:1 for 10px count labels.

Axe expects at least 4.5:1 for this small text. Full affected selectors and computed evidence are in the isolated JSON. Proposed minimal fix, **not applied**: adjust only affected foreground colors to meet contrast on their actual backgrounds while preserving the palette/layout, then rerun desktop/mobile scans. Disabled controls may qualify for an exception; inspect the complete list rather than blindly recoloring every muted element. Live authenticated admin axe scanning was not collected; these findings use the same source rendered against isolated data.

### Investigated test-harness issues, not confirmed application defects

- Chrome/Next rendered saved image attributes as absolute URLs; the assertion was corrected to compare URL pathnames. Actual order/path preservation passed.
- The homepage displays a product in two sections; the readiness locator was narrowed to the first matching heading. No application duplication bug was inferred.
- Initial dialog focus is Close rather than the product-name field despite the form's `autoFocus`. Close is inside the modal; Tab reaches the name field next. A recorded BODY focus entry had `document.hasFocus() = false`, representing browser chrome; no background application control received focus while the native modal was open. Radio keyboard behavior and Escape focus restoration passed. No modal accessibility fix was justified by that earlier over-strict assertion.
- Screenshots initially captured the product loading shell. Final scans explicitly wait for the product heading, hydrated wishlist control and visible images; only these final results support product-detail accessibility claims.

## Read-only database evidence and migration boundary

Live direct anonymous REST queries were limited to:

```text
products?select=id,status&order=id
products?select=image_version,image_create_key&limit=0
product_images?select=storage_path&limit=0
product_images?select=id,product_id,sort_order,storage_path,url&product_id=eq.108&order=sort_order
```

Results: eight active products (IDs 101–108); direct anonymous reads returned only active rows without an application status filter. Required image-management columns are available. #108's three ordered paths matched the authenticated admin API snapshot. This establishes current visibility/column availability, not complete policy correctness or a reorder transaction result. Public configuration was used only as request headers to the intended Supabase endpoint and was not printed.

Exact applied SQL, RPC/trigger definitions, effective grants, all Storage policies, bucket configuration, orphan inventory and migration history still require the prepared [read-only reconciliation checklist](migration-reconciliation-checklist.md) and [SQL verification queries](migration-reconciliation-readonly.sql). Those SQL scripts were not executed. The original migration and proposal remain unchanged; no repair or replay is authorized.

## Final local validation

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS. |
| `npm run lint` | PASS, final run clean. An initial unused fixture-loop variable warning was corrected in test infrastructure only. |
| `npm test` | PASS, 179/179, zero failures/skips/cancellations. Browser suites are separate scripts and are not included in this count. |
| `npm run build -- --webpack` | PASS, compilation, TypeScript and 32/32 generated pages. Preview server was stopped before the final build. |
| `npm audit --json --fetch-retries=0` | PASS, zero known vulnerabilities, 450 reported dependencies. Sandbox DNS initially failed; the permitted external registry query succeeded. |
| `git diff --check` | PASS; newly added untracked test/report files also received explicit whitespace checks. |
| Isolated browser runner | 13 functional PASS, 16 responsive combinations without overflow; overall exit 1 for known accessibility findings. |
| Final live public runner | 24 functional/read-only PASS; two product-detail scans contain the same accessible-name finding. Its exit code covers functional assertions; accessibility findings are recorded separately. |

## Remaining deployment gates and approval strategy

1. **Approve the two minimal accessibility fixes** before claiming final accessibility readiness. Current UI/behavior is preserved until approval.
2. **Live write lifecycle remains unverified.** If required, approve creating one uniquely named new draft product, uploading three small generated images, reordering/replacing/removing only that product's images, switching its status and retiring it. The test must capture API/database path snapshots before/after and leave a documented retired fixture. Existing products, especially #108, must remain untouched. Replacement/removal may delete only that fixture's unreferenced uploads. No hard delete, role/RLS change, reseed or migration is proposed. This live strategy was not executed because approval has not been granted.
3. **Live private-image denial needs an appropriate fixture.** No existing private Storage-backed photo was found. The approved new draft fixture above would allow testing anonymous/customer denial, admin access and cache headers without changing an existing product's visibility. Current coverage is mock-service integration plus unit tests.
4. **Migration provenance and existing Storage inventory:** collect the prepared read-only SQL evidence, reconcile the exact applied SQL/history on paper, and inspect any objects above the new image output cap. Do not run `db push` or repair to make history look aligned.
5. **Hosted deployment rehearsal:** environment values, canonical HTTPS origin, Supabase Auth redirect/email settings, actual Vercel upload limits/413 behavior and live image responses remain untested. No hosting dashboard was changed and no deployment occurred.
6. Preserve academic-demo scope: cart/wishlist/customer orders/reviews remain browser-local; other admin sections and metrics remain simulations. Browser tests here do not make them database-backed commerce features.

All currently authorized verification is complete to the limits above. A public production-readiness claim would exceed the evidence; the report supports a tested academic demo with explicit remaining gates.

## Approved follow-up — accessibility fixes and one live fixture

The user explicitly approved the two scoped accessibility fixes and one disposable live product. This section supersedes the initial audit's approval gates and accessibility findings.

### Accessibility fixes completed

- `WishlistButton.tsx`: accessible names are now `Add to Wishlist: [product name]` and `Remove from Wishlist: [product name]`. Visible text, native button behavior, pressed state, layout and wishlist persistence are unchanged.
- Admin colors were changed only in the reported shell/header/product-count/product-catalog roles. Sidebar small text is now `#AF9B97` on `#2B2226` (5.85:1); breadcrumb/count/catalog labels use `#786761` (5.04–5.29:1 across their audited backgrounds); header eyebrow uses `#954F65` on `#F6F0EC` (5.19:1). All exceed 4.5:1 for normal-size text. Disabled controls and unrelated layouts were preserved.
- Two focused unit regressions verify both wishlist actions/toggle semantics and the rendered admin text contrast roles. All **181 automated tests pass**. TypeScript, ESLint, Webpack build and npm audit pass; zero known vulnerabilities were reported.
- The updated isolated browser suite passes **14 functional scenarios**, **16 responsive combinations**, and **10 axe scans with zero violations**, including both wishlist toggle states. Space/Enter toggle the correct action; native button names and `aria-pressed` snapshots are recorded in `mock-results.json`. Dialog keyboard behavior remains intact. This verifies compatible semantics; it does not claim a manual screen-reader certification.
- An initial TypeScript invocation raced the production build while `.next/types` was regenerated. It was rerun sequentially after the successful build and passed. No source workaround was introduced.

### Actual live integration results and stop condition

**Live write lifecycle: blocked before creation; not verified.** The user-authorized fixture name is `SG-E2E-20261128-b9fd36fb`. Its product ID remains **null**, zero creation/mutation requests were attempted, and zero remote Storage paths were generated. The one-product approval has not been consumed by a created product. No retirement or Storage cleanup was necessary because no fixture exists.

Verified live reads/authorization:

- Admin sign-in and authenticated product reads succeeded. The current catalog has **15 existing products**; a complete read-only baseline was recorded.
- Anonymous and an existing signed-in customer were denied the admin page/API, with expected 401/403 API results and login/unauthorized destinations. No customer account data was modified.
- The user's visible Chrome session was independently observed on the protected admin page. Native UI automation loaded the product catalog and filled the unique new-product form with Draft selected; **Save was never pressed**.
- A passive local response observer confirmed the current 15 product objects equal the recorded baseline, including #108. The observer reads product response bodies and fixture image response headers only; it never reads cookies/tokens/request bodies or changes application responses/auth decisions. The temporary observer preview was stopped after testing.

Browser limitations and safety decision:

- The available older debug browser was headless. Newly launched headed test windows were not visible in the user's current desktop session; the user explicitly reported this. Reusing browser profiles also failed to retain an unambiguous administrator identity/navigation through the complete run.
- Native UI fallback reached the correct protected form in the visible browser, but file-picker and subsequent page actions could not be controlled reliably. Under the user's explicit instruction to stop if fixture isolation cannot be guaranteed, the agent stopped before submission and closed only the automation-opened unsaved product tab.
- This is a **testing infrastructure limitation**, not proof of an application CRUD or image defect. No authorization workaround, session-token extraction, schema/RLS change or broad cleanup was used to force a pass.

New evidence:

- [Final live status](e2e-evidence/live-fixture-results.json): explicit blocked lifecycle, successful read-only checks, zero attempted writes and required browser prerequisite.
- [Fixture journal](e2e-evidence/live-fixture-journal.json): null ID, `creationAttempted = false`, empty mutation/image/snapshot lists, full baseline and `existingProductsUnchanged = true`.
- [Pre-creation diagnostic](e2e-evidence/live-fixture-before-create-diagnostic.json): the initial navigation failure before any write.
- [Guarded live runner](../scripts/e2e/run-live-fixture.mjs): one-create journal guard, exact fixture-ID/name checks, same-image ownership checks, safe failure retirement logic and no raw SQL/storage writes. It must only be resumed once a user-visible browser can be authenticated and reliably controlled; its reuse mode expects dedicated local test browsers, not arbitrary user profiles.
- [Passive local observer](../scripts/e2e/observe-live-server.mjs): test-only preload, not part of the application runtime/build configuration. It is not enabled by normal `npm run start`.

### Current completion matrix

| Area | Current status |
| --- | --- |
| Wishlist accessible-name mismatch | FIXED; both toggle states and keyboard actions pass unit/browser/axe checks. |
| Reported admin text contrast | FIXED; audited colors exceed 4.5:1; desktop/mobile product screens have zero axe violations. |
| Isolated browser regressions | PASS, 14 scenarios, 16 responsive cases, 10 axe scans with zero violations. |
| Automated tests | PASS, 181/181; original 179 plus two focused regressions. |
| Live admin/customer/anonymous authorization and product baseline | PASS for the read-only checks above. |
| Actual live creation/update/single/multiple uploads/reorder/path preservation/replacement/removal/refresh/status/retirement/cleanup | NOT RUN; no fixture created. Mock passes are not substituted for live verification. |
| Live private fixture image access/cache/size validation | NOT RUN; requires the approved fixture and a controllable authenticated browser. Existing unit/mock evidence remains valid but is not a live result. |
| Existing data safety | PASS: all 15 existing product objects match baseline; #108 was not edited. No remote objects created/deleted. |
| Hosted production behavior | UNVERIFIED: no deployment, Vercel request/response tests, production callbacks or hosting setting changes. |

### Remaining deployment blockers

1. Supply a browser session that is both visible for real sign-in and reliably accessible to the automation tooling. The live write approval already exists; **do not request a second product allowance merely to retry**. Resume the same journaled, not-yet-created fixture name and enforce its one-create guard.
2. Complete the approved live fixture lifecycle and record actual database/storage evidence; retire that fixture afterward. Until then, live image replacement/cleanup/concurrency and private-image behavior cannot be certified from mock tests.
3. Obtain the read-only migration provenance/policy/grant/bucket/history evidence prepared in the reconciliation checklist. No migrations or repairs were executed.
4. Rehearse actual hosted environment values, canonical HTTPS origin, Supabase Auth callbacks and Vercel upload/image delivery limits. No commit, push or deployment occurred.

The accessibility work is complete in the audited scope. Full production readiness and the requested live-write lifecycle remain unverified for the concrete browser-control reason above; the report deliberately does not mark them complete.
