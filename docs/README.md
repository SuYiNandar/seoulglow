# SeoulGlow documentation

Use this index to distinguish current guidance from historical milestones. The application uses real Supabase authentication, products and image storage; customer cart, wishlist, orders and reviews are browser-local demos. Other admin demo records are in memory.

## Professor viva and project overview

- **Primary preparation:** [Code Viva Study Guide](CODE-VIVA-STUDY-GUIDE.md), covering source at `ed10221`, annotated code, 64 main questions and 64 follow-ups.
- [Project README](../README.md): local setup, commands, architecture and feature boundaries.
- [Static product-photo reference](../public/products/README.md): asset names and original image integration, not the current catalog authority.

## Current evidence and limitations

- [Production release record](production-release-report.md): actual Vercel release and read-only production smoke checks.
- [Latest browser verification completion matrix](final-e2e-testing-report.md#current-completion-matrix): 181 automated tests, 14 isolated browser scenarios and 10 axe scans in the recorded baseline. Earlier sections retain earlier results.
- [Schema/security comparison](security-schema-verification.md): all 32 supplied read-only checks, installed SQL comparison and disclosed sequence-privilege and migration-history limitations.

Mocked workflows are not live integration tests. Full live product/image write testing remains unverified. Production and database counts are dated snapshots, not current guarantees. Repository cleanup does not authorize live writes, SQL execution, migrations or deployment.

## Database reference and verification

Keep all SQL as reference; do not execute it as part of cleanup or ordinary app deployment.

- [Migration reconciliation checklist](migration-reconciliation-checklist.md) and [verification execution guide](migration-verification-execution-guide.md): retained procedures with historical-status notes.
- [Consolidated verification SQL](final-migration-verification-consolidated.sql) and [optional migration history SQL](final-migration-history-optional.sql).
- [Original 32-statement verification SQL](final-migration-verification-readonly.sql).
- [Supplemental reconciliation SQL](migration-reconciliation-readonly.sql) and [earlier read-only audit SQL](supabase-readonly-audit.sql).
- Historical [Supabase setup instructions](phase2b-supabase-setup.md): original path retained because automated tests read it. Do not reapply this setup.
- [Migration source](../supabase/migrations/), [proposal/reference SQL](../supabase/proposals/) and [saved SQL snippets](../supabase/snippets/) remain unchanged. Local source SQL is not automatically identical to the installed recovered SQL.

## Testing evidence

[e2e-evidence/](e2e-evidence/) remains at its original path because browser scripts write there. Selected mock evidence is tracked. Private live screenshots, journals and diagnostics remain ignored local artifacts; the testing report's local-only links will not resolve in a fresh clone. Preserve the mock/live distinction and do not publish raw database exports or authentication state.

## Historical archive

Historical test totals, pending gates and setup instructions describe their original milestone and do not override the current records above.

| Area | Preserved documents |
| --- | --- |
| Audits and refactoring | [Earlier final audit](archive/audits/final-audit.md), [readiness investigation](archive/audits/final-readiness-audit.md), [refactor report](archive/audits/refactor-final-report.md) |
| Development phases | [Catalog replacement](archive/phases/catalog-replacement.md), [Phase 1 stabilization](archive/phases/phase1-stabilization-qa.md), [database foundation](archive/phases/phase2b-database-foundation.md), [Phase 3A UI QA](archive/phases/phase3a-qa.md) |
| Release preparation | [Deployment preparation](archive/release/final-deployment-readiness.md), [approved release plan](archive/release/release-approval-plan.md), [original release manifest](archive/release/release-file-manifest.txt) |
| Earlier professor guides | [Code walkthrough](archive/professor/code-explanation-for-professor.md), [earlier demonstration/Q&A guide](archive/professor/presentation-guide.md) |

The release manifest preserves original release paths; it is not an inventory of the reorganized working tree. The Code Viva Study Guide remains the primary professor resource.
