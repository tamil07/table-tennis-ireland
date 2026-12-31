# Coding-agent handover

## Start here

This repository contains the Leeside club website and the national TT Clubs app. Read these files before changing behavior:

1. `openspec/changes/launch-cork-club-platform/proposal.md` — approved scope.
2. `openspec/changes/launch-cork-club-platform/implementation-status.md` — current implementation, blockers and personal-laptop handover.
3. `openspec/changes/launch-cork-club-platform/tasks.md` — full remaining checklist; unchecked work is not implemented merely because a schema/demo exists.
4. The affected `specs/<capability>/spec.md` and `design.md` — behavior and scenarios.
5. `docs/ACCOUNT_SETUP_README.md` — owner account actions; `docs/TRACEABILITY.md` — code mapping; `docs/WIX_MIGRATION_AND_MEMBER_PORTAL_PLAN.md` and `docs/PUBLIC_CONTENT_MANIFEST.md` — content/portal gaps and source destinations.
6. `openspec/changes/launch-cork-club-platform/runtime-design.md` — active command-service architecture, replacing the original normalized-table implementation assumption.
7. `docs/START_HERE.md` and `docs/DEPLOYMENT_STATUS.md` — old/new laptop resumption and non-secret observed/owner-confirmed setup outcomes.
8. `docs/PERSONAL_LAPTOP_LAUNCH.md` — ordered user-executable deployment guide, including fresh CLI login and HTTP/SQL-Editor fallback. The owner specifically wants no further agent subscription or application coding on that laptop.

Updated 4 December 2026. Later explicit user decisions take precedence. Keep requirements, tasks, status and README consistent when behavior changes. Do not silently mark a production feature complete based on synthetic UI.

## Current blocker and ownership

The office laptop still blocks Supabase database connections. On 12 November the owner reported personal-laptop setup progress; anonymous checks confirmed both public frontends in live mode and a working club-public response. Private API/jobs/mail/migration acceptance remains unverified; record owner outcomes in docs/DEPLOYMENT_STATUS.md. Do not bypass the office network, repeatedly retry remote writes, create another project or apply hosted migrations during the pause. The project already exists: `ttclubs`, ref `mkxqrkqwpvjtkjfjjckm`, region `eu-north-1` (Stockholm). The timeout does not prove the SQL is broken. Commands and the review-before-apply sequence are in the status/setup files.

Continue independent implementation/tests/builds and clearly labelled synthetic previews. Do not describe browser-local state as shared persistence, preview role selectors as authentication, or simulated notifications as email delivery. Real data needs complete RLS, permissions, auth/profile provisioning, backup and acceptance work. Never store passwords, tokens, service-role keys or private member records in git or public frontend variables.

Fresh CLI login and HTTP settings belong in docs/PERSONAL_LAPTOP_LAUNCH.md: office sessions, exports and proxy/VPN settings do not transfer. Recreate private local files and exact provider settings on the personal connection; never disable TLS checks. The handover must remain usable without another coding-agent subscription.

The user owns the platform, repo and shared cloud infrastructure. Individual Leeside management accounts administer club content, membership, sessions and communications. Gmail addresses are contact/recovery identities, not legal owners or shared admin login credentials. Club roles and membership products must be editable at runtime, with revocation enforced server-side on subsequent requests.

## Repository and implementation boundaries

Current operational source is `packages/domain/src/operations.ts`, `packages/ui/src/ClubPortal.tsx`, `ClubAuth.tsx`, `ClubPublished.tsx` and `club-client.ts`, backed by `supabase/functions/club-api`, `club-jobs`, `club-public` and migration `202611080001_club_runtime.sql`. Both clients use the same command store. `club_runtime` is canonical; the original normalized schema/venue RPCs remain legacy foundations, not an inventory to dual-write. Read runtime-design.md for the deliberate pilot aggregate/CAS tradeoff and load-testing gate.

Run `npm run prepare:functions` before Deno checks/tests/deployment. It stages canonical rules in ignored `supabase/functions/_shared/domain`; never edit or commit generated copies. `deploy:backend` prepares them automatically and uses HTTP bundling without Docker. Generated source alone is not deployment evidence. Both public frontend URLs and club-public availability were observed on 12 November; private API/jobs/version mapping and owner acceptance remain unverified.

`VITE_ENABLE_LIVE=false` is the default. Live mode uses verified Auth and server-side permission checks and must not silently fall back to synthetic persistence. A personal-laptop `.env.local` does not configure Cloudflare Git build variables; those must be set separately before Git builds can publish live mode. Never pass server secrets to Vite.

- `apps/club-web`: React/Vite Leeside public website, current Cloudflare target.
- `apps/platform`: React/Vite national PWA; its public URL/sign-in screen is now verified anonymously, with authenticated acceptance pending.
- `packages/domain`: shared domain types, rules and unit tests.
- `packages/ui`: reusable UI, including `SessionBookingDemo.tsx` and `booking.css`.
- `supabase/migrations`: versioned schema/RPC source, not proof of hosted application.
- `supabase/tests`: database tests; `plain_postgres_auth_fixture.sql` is CI-only and must never be applied to hosted Supabase.
- Root club HTML/PDF files are source material, not automatically public assets. Preserve unrelated/untracked owner files. Do not publish PDFs without inspecting their contents and intended purpose.

Keep website/app/backend in this repo for at least one live pilot year. Review extraction only after that period and three or more clubs. Do not fork the national app/backend per club or create a generic website-hosting service without a new decision.

## Decisions that must not regress

- Table booking (board rules, 22 November 2026): **two player places per table**; tables 1–6 coached, 7–12 reservable; one member books and may add a partner for the other place; one active place per player per session. Bookings open 14 days ahead and are confirmed instantly. A cancelled or released place is offered to the waiting list (60-minute offer). Players check in; staff release unchecked places 10 minutes after the start. Public holidays and club-added closures stop booking. Assistant rota out of scope. Authority: `openspec/changes/launch-cork-club-platform/specs/table-practice-booking`.
- Synthetic booking UI is reused by both frontends, only under Leeside in the app. Twelve tables, six initial coaching allocations and a two-hour cancellation cutoff are demo defaults; new waiting offers use the approved sixty minutes, while historical thirty-minute saved fields/issued deadlines are preserved; the live bootstrap starts empty and managers configure real inventory/policy through the supplied forms.
- Attendance is independent of booking. Record expired/no-membership attendance and alert staff. QR or direct app presence is the pilot path; Not attending from home is separate and never counts as attendance. NFC purchases are parked.
- Memberships/payment dates are manually managed; no payment gateway. Default expiry notice goes to player/guardian and current management at the end of the inclusive expiry day in Europe/Dublin. Optional advanced 10/3-day reminders are disabled by default. Optional acknowledgements require the admin's selection.
- Trial: one calendar month by default, management configurable; trial-end reminder to adult/guardian then membership team.
- Internal matches support doubles/guests; opponent review, five-day inaction auto-approval, coach dispute resolution, incomplete matches excluded from statistics, no initial internal rating. External tournament results/reflections have distinct provenance/review rules; read their specs.
- Private coach notes, published development summaries and participant reflections have different access scopes. Never infer public access from a club website role.
- Leeside timetable is owner-confirmed; preserve it unless changed explicitly. The separate timetable draft has conflicts. Wix content consent is confirmed; inaccessible news/media/policies are still import gaps, not invented content.

## Next implementation order

1. Follow docs/START_HERE.md, run setup:doctor and verify:local, and check docs/DEPLOYMENT_STATUS.md before repeating any first-time account/bootstrap steps.
2. Complete source-backed Wix content/pages/media and real navigation; use honest source links for missing archive/calendar/policy material. Track every deferred source item.
3. Use the implemented operational forms/command service and read the current task ledger for remaining advanced cases. Do not rebuild the old standalone preview or assume all feature screens are still missing. Auth, membership/manual payments/trials, grants, table/hall operations, attendance/reports, scoring/tournaments/reflections, coaching and notification source now exist.
4. Maintain adversarial tests for the active store and SQL commit guards. The old normalized bookings foundation is not the new inventory. Verify capacity, uniqueness, resource conflicts, guardian scope/revocation, stale writes, retries, review/privacy and email suppression when modifying rules.
5. After owner connection handover, follow the supplied launch scripts to apply migrations/deploy functions, bootstrap the real owner and configure exact Auth callbacks, sender/provider and schedule. Verify website/app cross-device synchronization and authorization; do not mark it passed from local mocks.
6. Complete backups/restore, privacy/safeguarding configuration, retention jobs, monitoring, domain cutover/rollback and live acceptance before importing real members. Broader pilot recruitment is parked; native store releases follow the PWA pilot.

These are ordered implementation streams, not claims that setup is the sole remaining task. The full task checklist remains authoritative.

## Checks and deployment

Use Node 22 (`.nvmrc`) and repository lockfile. Run `npm ci` if dependencies are missing, `npm run check` for type checks/tests/both builds, and `openspec validate launch-cork-club-platform` when the OpenSpec CLI is available. Add meaningful tests for new domain/security rules. Record unavailable checks honestly.

Backend checks use the explicit standalone function config (automatic npm resolution), so a clean CI checkout does not depend on a populated root node_modules directory. Run `npm run prepare:functions`, then `deno check --config supabase/functions/deno.json supabase/functions/club-api/index.ts supabase/functions/club-jobs/index.ts supabase/functions/club-public/index.ts` and `deno test --config supabase/functions/deno.json --allow-env --allow-net supabase/functions/runtime.integration.test.ts` (or `npx --yes deno ...`). The HTTP test uses local fake Auth/PostgREST, not hosted accounts. Isolated SQL checks are `supabase/tests/venue_qr.sql` and `runtime.sql` after the CI fixture/migrations. Frontend smoke test: start the website, install Playwright Chromium if missing (`npx playwright install chromium`), then `npm run test:browser`; it refuses live mode.

Personal-laptop helpers: `setup:personal` reviews connection/dry-run only; `setup:migrations` generates an ignored SQL-Editor bundle; `setup:env` preserves existing private files; `setup:bootstrap` emits non-destructive owner setup; `setup:schedule` emits private Vault/cron SQL. Scripts generate files locally and must not be executed against hosted accounts during the pause. Generated environment/bootstrap/schedule files, backups and screenshots are ignored.

Local servers: `npm run dev --workspace @tti/club-web -- --host 127.0.0.1 --port 4173` and `npm run dev --workspace @tti/platform -- --host 127.0.0.1 --port 4174`. Root script argument forwarding is not equivalent to these workspace commands.

Cloudflare website: `npm run build:club`, then `npm run deploy:club`, config `wrangler.club-web.jsonc`, Worker `table-tennis-ireland`, URL `https://table-tennis-ireland.ttclubsie.workers.dev`. Main is connected to Cloudflare Builds. Git push is not deployment verification: check the served assets/build result after each change. Never deploy the platform over the website Worker. See `docs/CLOUDFLARE_DEPLOYMENT_PLAN.md` for historical evidence.

When reporting completion, give commit/push status, checks run, actual deployment evidence, remaining blockers and links to the status/setup files. Do not repeat credentials or claim every target feature is complete while tasks remain open.

## Automated handover regression checks (9 November 2026)

`npm run verify:local` is the owner-facing full local command; it runs `check`, `test:edge` and temporary browser workflows for both clients. It does not log in, migrate, deploy or modify private files. Browser builds use fake settings and separate temporary output, preserving deployable dist. `npm run check` now includes 92 domain tests, 8 live-adapter unit tests and 12 setup-helper tests. Run this command when changing helpers or the adapter.

`test:browser:local` manages browser prerequisites/builds/ephemeral ports/server cleanup automatically. See docs/TESTING.md for first-use downloads and Linux OS libraries. Keep owner setup independent of Docker/Deno installation; the script can obtain the free Deno runtime. The database integration suite remains a CI/developer check: loopback-only `tti_test` database, actual SQL CAS/RLS guards, actual API/rules, explicit local Auth/PostgREST adapters. Never point tests or fixtures at hosted Supabase. CI also reruns the generated migration bundle/bootstrap and tests both built frontends.

New environment generation supports localhost and 127.0.0.1:4173/4174; existing files are preserved, so document adding missing exact origins rather than overwriting them. Owner bootstrap requires a canonical lowercase UUID. Keep OpenSpec deployment-and-handover scenarios, tests/status and personal guide synchronized.

The preview URL parser must strip terminal control characters: Vite colours the port in CI/Windows. Keep its regression test and verify browser runner changes with `CI=true npm run test:browser:local`. Browser checks await UI state rather than fixed sleeps; synthetic failure screenshots and CI annotations must remain free of live records.

## Resumption and production safeguards — 12 November 2026

Use `npm run setup:doctor` for a read-only, offline local inventory. Strict local maintenance configuration checks are `npm run setup:doctor -- --production`; neither proves provider acceptance. On another laptop needing only client settings, use `npm run setup:env -- --frontend-only`, preserving the existing server token. Never overwrite deployed secrets with a freshly generated token without coordinating the function and Vault/cron values.

Production build:club/build:platform now require explicit live mode and the existing pilot project URL; deploy:club/deploy:platform rebuild through those guards before publishing. Root check/build and browser workflows retain synthetic testing. Cloudflare Git builds must set the public build variables independently of laptop files; a missing configuration should fail the build and preserve the live release. Do not weaken this guard to turn a deployment check green. Direct custom CLI commands bypassing repository deployment scripts are outside this guarantee.

Current check includes 100 unit tests and 12 setup/helper regressions, plus the existing HTTP/browser/SQL integration layers. Keep START_HERE, DEPLOYMENT_STATUS, the launch guide and OpenSpec aligned. Preserve owner PDFs and private/generated files; commit only source and non-secret setup outcomes.

## Player and membership integrity — 16 November 2026

Read docs/MEMBERSHIP_WORKFLOW.md for the corrected account/player/type/period flow. Adult creation must not require guardians; juniors require eligible adult guardians. Independent add/edit forms reset only after their own successful save. Renewal appends a new period and preserves prior history; correction preserves unchanged-type snapshots and supports retired types/trials. Zero receipts need no invented payment date. Active periods cannot overlap; a cancelled trial does not restore self-service eligibility. Current Auth lookup protects profile claims, including legacy phone-only sources, with fail-closed lookup errors. These optional JSON-store fields require no new SQL migration or owner bootstrap. Owner backend/frontend updates and authenticated acceptance remain open; source tests do not update hosted services. Tests: membership-integrity.test.ts, runtime.integration.test.ts and scripts/membership-browser-check.mjs in both frontend browser workflows. Keep user PDFs and generated function-local copies out of commits.

Correction 3f6496d passed all four Quality jobs. Its automatic Cloudflare website build succeeded and public assets contain the new UI; the older automatic-build failure did not recur. The app still serves its older UI, and backend release/acceptance was not performed by this agent. Next owner update is deploy:backend then deploy:platform (deploy:club only if needed), preserving existing secrets and owners. Empty payment-date support requires the backend update. See DEPLOYMENT_STATUS for dated asset/build evidence; website publication alone does not complete the release.

## Website presentation and management usability — 17 November 2026

The public website was redesigned and the shared workspace gained an Overview tab, sidebar navigation and people search. Presentation only: no backend, migration or permission change. Read the "Presentation layer" section of `openspec/changes/launch-cork-club-platform/design.md` and tasks section 16 before touching `apps/club-web/src`, `ClubPortal.tsx` navigation or `operations.css`. Keep the documented section anchors (`#sessions`, `#club-portal`, `#join` etc.) and existing tab names; browser tests depend on them. Run checks under Node 22. Source verified locally only; owner deployment and visual acceptance remain open (task 16.8). Never add invented testimonials, photographs, statistics or news.

## Timetable management — 22 November 2026

One editable timetable (weekly definitions, one-date changes and closures) generates the dated sessions that table booking, the public calendar and the subscribed calendar feed all read. Maintainers and coaches make changes; every change is in the history. Closures and one-date changes do not cancel or move bookings: staff review them. Specification: `openspec/changes/launch-cork-club-platform/specs/timetable-management`.

## UX review backlog — 30 November 2026

Tasks section 25 lists the review findings for booking, management screens and the website, with status. Planned `ClubPortal.tsx` split layout is in 25.21. Check the Cloudflare build result after every push (25.23); a green GitHub run is not deployment evidence.

## Opening-hours bookings and club-wide pause — 4 December 2026

Read docs/TABLE_BOOKING_SETUP.md and OpenSpec tasks section 28. `settings.tableBookingsEnabled` is optional (missing means enabled); only the owner/current access managers change it through audited `booking_settings`. Enable reconciles dated sessions from saved/approved-default opening hours. Pausing never deletes reservations or closes the hall: it blocks requests/walk-ins/waiting joins/offer acceptance/cross-session rescheduling, including staff/stale clients, and suppresses new queue offers. Permitted existing cancellation/decline/check-in/staff release/within-session moves remain. Holidays/closures always take precedence over enabling. Reuse shared `tableBookingsAvailable` in clients, server and scheduler policy; do not rely on hidden controls. Public status uses no-store JSON and the existing sixty-second closure poll. No new SQL migration for this switch; owner backend/app deployment and earlier booking-v2 guard acceptance remain required.

New regressions: booking-availability.test.ts and expanded runtime/public HTTP/shared browser tests. Current source has 171 unit tests and 20 setup/helper regressions; final release results belong in implementation-status and DEPLOYMENT_STATUS. The current desktop tab is "Table bookings"; phone quick links use Home/Tables/Check in/Inbox. Family self-attendance navigation/forms remain available and server projections/actions still restrict ordinary adults to themselves and linked children. Broader feature switches and repeated join-form onboarding are still separate tasks. Preserve the owner PDF and generated/private files.

f231143 passed all four Quality jobs and the automatic website build; public website assets include the new controls. Backend and app updates/live acceptance remain owner work (28.9); do not infer them from the website release. Full OpenSpec validation now passes after unchanged-rule normative wording fixes. The prior browser failure/stale-label follow-up is resolved in this source release.

## Legacy state compatibility — 4 December 2026

The original pilot JSON lacks `publicHolidays`; direct `.find` during timetable generation reproduced the reported error. `upgradeClubState` supplies only that known omission and validates core structure without resetting members, bookings, settings, permissions, hours, closure decisions or revision. Use it at server/client read and domain command/view boundaries. Reads must not persist a repair or recreate state; normal authorized CAS commits may save the default. Malformed explicit data must fail clearly, never be replaced with fresh demo/empty-club data. Historical snapshot regressions are mandatory when adding fields; fresh demo tests alone missed this gap. Source has 191 unit tests and 20 setup/helper cases. See tasks 29 and deployment status for final verification; owner backend/app deployment and original-action retry remain separate. Do not reset/re-bootstrap or ask for a private database export to fix this compatibility issue.

b78d922 passed all four Quality jobs and the automatic website build; public website assets contain the client compatibility code. No backend/account mutation or original private-action test was performed. The triggering section/button is still unconfirmed; do not claim the owner's particular failure is resolved from the synthetic reproduction alone.


## Management and onboarding workflows — 4 December 2026

Read docs/MANAGEMENT_FEATURES.md and OpenSpec section 30. Overview owns the single application and self-service family/profile/trial controls. People & memberships has focused Player records / Membership periods / Membership types / Payments & trials areas; keep independent editor drafts/resets and renewal/snapshot integrity. Public Open tables links into booking. Runtime settings.features default missing fields on; access managers change them through feature_settings. Applications are guarded server-side (join/child/trial), with staff/manual management retained. Generic feature availability does not replace booking pause/history rules or make previously published files private.

member_app_settings validates a plain HTTPS origin and requires explicit readiness before the website replaces its embedded workspace. Do not silently enable this gate while the separate app Worker still serves an older release. Public projection and same-tab links carry club/view through Auth; no extra Vite variable is needed.

Invitations are email-bound, seven-day, club-scoped, explicit adult acceptance, current verified Auth email and current issuer access checks. The nonsecret invitation ID/link alone grants nothing. Invitation outreach is the only unregistered-recipient mail exception and uses existing leases/budget/idempotency; ordinary mail retains verified current-Auth/guardian checks. Invitation addresses/audit deltas are access-manager-only. Contact preferences are private to family/membership staff, up to five alternates; preferred contact is for manual follow-up, never an unverified email redirect or sign-in identity. Missing optional fields must keep historical records unchanged. No new migration/bootstrap is needed for these JSON fields; owner backend/app release and live acceptance are separate.

Current source checks: 210 unit cases (189 domain / 6 website / 15 adapter), 20 setup/helper regressions, nine edge cases and both browser workflows; final release/CI evidence is in DEPLOYMENT_STATUS. The SQL integration suite now has a management/invitation/contact step; no hosted fixtures or new migration are introduced. A retired type stays retired when its metadata is edited. Pending privacy/retention review includes invitation/contact history.

Release cd3dd63 passed all four Quality jobs and the automatic website build; public website asset index-E2_cmqiq.js contains these workflows. App remains on index-DqsWVq3w.js. Owner updates all three backend functions and app before real use and readiness opt-in (30.8). Preserve current backend privacy projections when reverting frontend presentation: earlier API versions do not redact new invitation/contact fields. See DEPLOYMENT_STATUS for exact proof and pending gates.


## Resumed contact integrity and larger crest — 4 December 2026

Read OpenSpec 30.11–30.12. claim_profile preserves alternate contacts from both profiles and refuses conflicting identifiers or more than five combined contacts; it never replaces the target Auth email. A removed preferred mobile falls back to an available manual-contact method. Current source has 213 unit cases (192 domain / 6 website / 15 adapter), 20 setup/helper cases and nine edge cases; final CI/browser/publication proof belongs in DEPLOYMENT_STATUS. No new SQL migration/bootstrap is needed.

The owner approved a 50–60% larger Leeside crest: 136px from 88px (+54.5%) using the existing icon-512.png on home/PageShell pages. Maintain header control bounds across 320–1440px and near menu breakpoints, short-phone dropdown scrolling and matching anchor padding. The national app brand remains independent. Preserve the untracked owner timetable PDF.

2415f48 passed all four Quality jobs, including exact-source browser workflows and real SQL, and its Cloudflare website build succeeded. Public home/About checks at 320/390/1440px confirm a 136px crest, in-bounds header controls, no JS errors and asset index-xczlLlvu.js. App still serves index-DqsWVq3w.js; backend/app/private acceptance remains owner task 30.8. See DEPLOYMENT_STATUS for proof.


## Production review / existing domains — 31 December 2026

Use docs/PRODUCTION_READINESS.md and docs/DOMAIN_CUTOVER_CHECKLIST.md, OpenSpec 31–32. Source-claim ownership must be checked against Auth for invite_claim and claim_record (including legacy phone-only sources); issuer access/current recordEmail must still match and privileged sources use assisted linking. Preserve historical audit/text while moving operational references. Private snapshots and asynchronous workspace/Auth callbacks must remain scoped to the current account/club. No new SQL migration is required for these corrections.

The club reports leesidetabletennis.com and leesidetabletennis.ie plus info@leesidetabletennis.com. Primary .ie and forwarding to club Gmail are recommendations awaiting management agreement. Preserve existing DNS/mail and verify registrar access for both domains; nameserver delegations currently differ. Do not change canonical URLs, DNS, mailbox settings or account ownership merely from a documentation update.

Verified review source ae15498 passed all four Quality jobs: 228 unit cases (207 domain / 6 website / 15 adapter), 20 setup/helper cases, nine edge cases, both full browser workflows and actual SQL. Cloudflare build succeeded; public phone website assets are index-BJIGZEza.js / index-6_LwoNkE.css with no overflow or JS errors. App remains on index-DqsWVq3w.js; backend/app/private acceptance and domain/mail changeover remain owner work. New narrow-app Walk-in labels remove inherited pill padding/borders; preserve existing overflow checks. Final documentation commits do not imply provider mutation.

## Hard-coded-value review — 31 December 2026

Read docs/HARDCODED_VALUES_AND_GO_LIVE_REVIEW.md and OpenSpec 33 before the next real-member release. This is a documented audit, not an implemented cleanup. Current main 311a7ec CI has passing check/browser jobs and failing HTTP/SQL jobs: first-future-session fixtures pick New Year’s Day after the evening cutoff. Keep holiday/CAS guards; use explicitly eligible fixtures and controlled boundary tests. Local probes also confirm upgradeClubState fills blank privacy/policy settings and mutates input, fresh-club offers last 30 instead of the approved 60 minutes, and static homepage hours conflict with holiday booking closures. Preserve manager-saved data, historical state and issued offers; do not silently publish imported policy drafts or overwrite settings. Public subscriptions/news/policy pages still have static/live source divergence. Existing fixed pilot/project guards and the one-year repository boundary remain authoritative. Latest observed public website/app assets remain index-BJIGZEza.js / index-DqsWVq3w.js; backend/app/live acceptance stays owner work.

## Current public data cleanup — 31 December 2026

Read docs/PUBLIC_TIMETABLE_MEMBERSHIP_AND_POLICIES.md and OpenSpec 34. Shared validated public data now feeds homepage hours/next-session/structured data, calendar, catalogue and saved policies. Keep contacts unchanged; imported news/events remain. No live fixed-price/open-hours fallback; zero/empty/error states are intentional. Calendar subscriptions use the public API; retain future cancelled UIDs and describe refresh delay/manual replacement of the old static subscription. Blank policy settings must stay blank on reads; old saved settings are preserved and imported text is a draft until saved. Current Dublin year and reference-derived choices replace the 2026 default. Eligible HTTP/SQL fixtures must retain legacy-state tests while skipping closed holidays.

Local verification: 238 unit cases, 20 helpers, ten edge cases, both complete synthetic clients and a separate public browser workflow intercepting all external requests at https://public-preview.invalid; SQL suite type-checks. The public workflow builds to a separate temporary directory, contacts no hosted Auth/backend and does not weaken the normal smoke test’s live-mode refusal. Final CI/SQL/publication evidence belongs in DEPLOYMENT_STATUS. No new migration/bootstrap/secrets; owner updates all three functions and app and reviews previously stored policy text before real-member use (34.8). Waiting-offer duration and other audit gates remain open.

## Public calendar and optional shop — 31 December 2026

Read docs/PUBLIC_TIMETABLE_MEMBERSHIP_AND_POLICIES.md (OpenSpec 34) and docs/CLUB_SHOP.md (35). Public hours/next session/calendar/ICS use current timetable/closure/holiday data, cancellation UIDs persist, current membership prices have no fixed fallback, and policies use saved management values. Existing contacts stay. Source 1ccfc63 passed all four Quality jobs and Cloudflare website build; backend/app/subscriber acceptance remains owner work. New waiting offers use the approved sixty minutes despite retained historical hold settings; preserve already issued deadlines.

The shop flag defaults OFF for missing historical settings. Club-only sellers require current `shop` permission; verified adult outsiders may order without joining. Canonical transitions/projections live in club-shop.ts, dispatched by operations.ts; never mix order receipts with membership payments. Acceptance reserves stock under aggregate CAS, fulfilment consumes once, explicit inspected returns restock, manual refunds do not transfer money. Stale current prices require review; old snapshots persist.

Shop photos require the private bucket/directory migration 202612310001_club_shop.sql, reviewed/applied by the owner from the permitted connection. Do not apply it during the office pause. Stage canonical shop/media modules with prepare:functions. Normal JSON commands cannot forge trusted upload metadata; on uncertain commit outcomes reread before cleanup and never delete committed photos. Gated public images use no-store; off hides catalogue/photos/new orders but retains private history. Keep real terms, shop retention/export/deletion, storage/mail/backups and private acceptance as explicit gates. shop.integration.test.ts uses local fake services only; SQL and both-client/public browser suites exercise the source. Never turn on the live shop as deployment proof.

Local shop follow-up verification: 268 unit (239 domain/7 website/22 adapter), 20 helpers, 11 backend cases; both full synthetic clients/public-data browser workflows and a direct local website self-test pass. Real isolated local PostgreSQL passed fixtures plus eleven API steps; disposable resources removed. OpenSpec validation passes with nonblocking wording/length warnings; doctor zero failures/four expected configuration warnings. Exact-source CI/website proof is recorded in DEPLOYMENT_STATUS after push; owner media migration/backend/app/terms/retention/private acceptance remains separate.

Shop rollback rule: after customer data exists, preserve the current backend shop projections. Pre-shop club-api versions can return the unknown shop blob without buyer redaction; flag-off alone does not make such a backend rollback safe. Revert UI presentation independently or retain reviewed backend privacy guards.

Final receipt correction/release 708274f passed all four Quality jobs (53033105643), including 269 unit cases (240 domain/7 website/22 adapter), 20 helpers, eleven backend cases, both full clients/public browser and actual SQL. Cloudflare website build b82aad0f-fac0-4ad7-a128-82fad7d66803 passed; public index-CBDIbx4r.js renders current calendar/subscriptions and hides the off shop without JS errors/overflow. App remains index-DqsWVq3w.js. Full proof and pending owner migration/backend/app/terms/retention/private acceptance are in DEPLOYMENT_STATUS and tasks 35.9–35.10. Receipt references may be reused after full reversal, never while another active entry uses the same method/reference. Preserve originals and snapshots.
