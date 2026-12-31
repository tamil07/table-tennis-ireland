# OpenSpec traceability

Optional `club-shop` (OpenSpec 35): `club-shop.ts`, `shop-media.ts`, canonical `operations.ts`, `ClubShop.tsx`/`ShopPage.tsx`/client upload helpers and all three functions. Migration `202612310001_club_shop.sql` extends the private customer directory and creates the private media bucket. Domain/boundary/media, actual-handler, SQL and shared/public browser tests cover stock/price/payment/revocation/privacy/off rules. [CLUB_SHOP.md](CLUB_SHOP.md) records limits, research, operation and owner-only release/retention gates.

Public-data cleanup (OpenSpec 34): packages/ui/src/public-club-data.ts and ClubPublished.tsx validate/share current data; App.tsx/CalendarPage.tsx/Pages.tsx render timetable, subscriptions, catalogue and saved policy; club-public/calendar-feed.ts keeps cancelled UIDs. published-policy.test.ts, public-club-data.test.ts, public.integration.test.ts and scripts/public-browser-check.mjs cover the rules/real handler/intercepted browser boundaries. See PUBLIC_TIMETABLE_MEMBERSHIP_AND_POLICIES.md for owner release and acceptance.

31 December production/domain review: `operations.ts::invite_claim/claim_record`, `_shared/runtime.ts::execute`, `record-claims.test.ts` and runtime HTTP tests cover current issuer/address/privilege and independent Auth ownership checks, scoped operational reference moves and preserved attribution. `ClubPortal.tsx`, `ClubAuth.tsx`, `useSignedIn.ts` and the shared browser workflow cover account/club context isolation. OpenSpec sections 31–32 map these corrections and the pending domain changeover to [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md) and [DOMAIN_CUTOVER_CHECKLIST.md](DOMAIN_CUTOVER_CHECKLIST.md). No domain, mailbox or hosted account mutation is implied.

Latest management/onboarding source: [MANAGEMENT_FEATURES.md](MANAGEMENT_FEATURES.md). Update backend and app before enabling app redirection; optional JSON additions require no new SQL migration or owner bootstrap. Hosted acceptance remains pending (OpenSpec section 30).

Legacy-state compatibility (4 December): `operations.ts::upgradeClubState`, server `_shared/runtime.ts::load` and `club-client.ts` cover the original missing holiday collection without resetting records or writing on read. `state-compatibility.test.ts`, adapter tests and API/public/PostgreSQL integration fixtures cover historical input and malformed-data refusal. Specification: deployment-and-handover; tasks section 29. Owner retry remains separate from reproduction/source checks.

4 December booking availability: `operations.ts` (`booking_settings`, shared session/closure policy and offer eligibility), `session-booking.ts` (pause enforcement and queue suppression), `ClubPortal.tsx`, `booking/BookingBoard.tsx`, `booking/RescheduleBookingForm.tsx`, `ClubPublished.tsx` and `club-public` implement the stored club-wide control. `booking-availability.test.ts`, existing API/public HTTP suites and the shared browser workflow cover the source. Owner operation/deployment instructions: [TABLE_BOOKING_SETUP.md](TABLE_BOOKING_SETUP.md). No new SQL migration is introduced by this optional JSON field; existing migration and hosted acceptance gates remain open.

The source of truth is `openspec/changes/launch-cork-club-platform`. This map prevents the demonstration UI or implementation details from silently redefining approved behavior.

The active architecture is the private `club_runtime` aggregate and command service, described in [runtime design](../openspec/changes/launch-cork-club-platform/runtime-design.md). Earlier normalized tables/QR RPCs remain legacy foundations and are not dual-written by the portal. Every row below means supplied source and local verification, not hosted acceptance.

| OpenSpec capability | Primary current source | Supplied workflows / remaining gate |
| --- | --- | --- |
| `identity-and-access` | `packages/ui/src/ClubAuth.tsx`, `club-client.ts`, `packages/domain/src/operations.ts`, `routes.ts`, `club-api` | Verified auth, current grants/guardians, profile claim, My Clubs; provider/live acceptance pending |
| `club-content` | `ClubPublished.tsx`, `ClubPortal.tsx`, `club-public`, `apps/club-web/src/App.tsx`, `styles.css`, `index.html`, `packages/domain/src/presentation.ts` | Plain-text CMS, JSON/RSS/ICS; modern responsive/dark-mode website with next-session card (17 Nov); Wix archive/media import partial |
| `membership-management` | `operations.ts`, `ClubPortal.tsx` | Editable catalogue/manual periods/payments/trials; hosted mail/permission acceptance pending |
| `booking-management` | `session-booking.ts`, `operations.ts`, `ClubPortal.tsx`, `202611080001_club_runtime.sql` | Full-session two-place inventory, instant confirmation/waiting offers/reschedule, hall/table settings, SQL CAS/uniqueness; hosted concurrency acceptance pending |
| `member-communications` | `operations.ts`, `club-jobs`, `_shared/runtime.ts` | Recipient checks, leases/retry/idempotency, global budget; sender/cron/SMTP/live delivery pending |
| `attendance-tracking` | `operations.ts`, `ClubPortal.tsx`, `club-api` | Direct/rotating QR/guardian attendance, absences, corrections/reports; venue acceptance pending, NFC parked |
| `match-records` | `operations.ts`, `ClubPortal.tsx` | Validated scores, singles/doubles/guests, review/dispute/autoapproval, incomplete exclusion |
| `tournament-management` | `operations.ts`, `ClubPortal.tsx` | Leagues/knockouts/byes/delegation/fixtures/external events; advanced structural edits remain |
| `player-development` | `operations.ts`, `ClubPortal.tsx` | Private coach notes, summaries/goals with two-party sign-off; policy/retention acceptance pending |
| `tournament-reflections` | `operations.ts`, `ClubPortal.tsx` | Private player/guardian tags/notes/revisions, filtered coach counts/contributing observations |
| `club-administration` | `operations.ts`, `ClubPortal.tsx`, `operations.css`, `presentation.ts`, `club-api` | Scoped grants, policy editor, shared work, audit, privacy requests/export/retention subset; Overview tab, sidebar navigation and people search (17 Nov) |
| `deployment-and-handover` | `scripts/`, `wrangler.platform.jsonc`, `docs/PERSONAL_LAPTOP_LAUNCH.md`, `AGENTS.md` | Login/environment, migration/HTTP fallback, bootstrap/functions/schedule helpers; owner executes account-required steps |

Current resumption files: `docs/START_HERE.md`, `docs/DEPLOYMENT_STATUS.md`, `scripts/setup-doctor.mjs`; production guard/rebuild commands prevent publishing synthetic assets through the documented deployment scripts. Frontend-only preparation preserves existing server secrets.

Additional handover verification: `scripts/setup.test.mjs`, `packages/ui/tests/club-client.test.ts`, `scripts/verify-local.mjs` and `supabase/functions/database.integration.test.ts`. See [TESTING.md](TESTING.md) for the one-command local path, CI SQL coverage and explicit mock/live boundaries.

Shared domain tests: `operations.test.ts`, `session-booking.test.ts`, `routes.test.ts`; HTTP tests: `supabase/functions/*.integration.test.ts`; database guards: `supabase/tests/runtime.sql`; synthetic browser walkthrough: `scripts/browser-smoke.mjs`. Prepare generated function-local rules before Deno tests. Exact latest counts/results are in implementation-status.md.

Membership/identity correction (16 November): `packages/domain/src/membership-integrity.test.ts` covers separate renewals, snapshot preservation, unpaid dates, retired types, repeat trials, guardian scope, account flags, missing edit targets and identifier collisions. `runtime.integration.test.ts` adds current Auth proof, lookup-failure refusal and profile-claim replay checks. `scripts/membership-browser-check.mjs`, called by both frontend browser workflows, covers adult/junior creation, independent editors and append-only renewal. Owner instructions and deployment boundaries are in [MEMBERSHIP_WORKFLOW.md](MEMBERSHIP_WORKFLOW.md).

Public source-to-destination status is maintained in [the content manifest](PUBLIC_CONTENT_MANIFEST.md). Root [AGENTS.md](../AGENTS.md) is the entry point for a new coding agent.

## Change discipline

All capability files reviewed for delivery reconciliation on 7 November 2026. See [implementation status](../openspec/changes/launch-cork-club-platform/implementation-status.md) for remaining work and the owner's personal-laptop Supabase handover. Hosted migrations are not applied. The club-supplied `Leeside Table Booking.html` is a visual source, not a Claude runtime dependency.

1. Change requirements and scenarios in OpenSpec before changing behavior.
2. Update `tasks.md` and this table when the implementation surface changes.
3. Link tests to the relevant capability in test names or comments.
4. Never mark an OpenSpec task complete based only on a visual mock-up.
5. Run `openspec validate launch-cork-club-platform` and `npm run check` before merging.

Presentation work (17 November): `packages/domain/src/presentation.test.ts` covers `nextWeeklySession` and `clubOverview`; `scripts/browser-smoke.mjs` (both frontends) covers the Overview tab, people search and the website mobile menu. Technical description: the "Presentation layer" section of `design.md` in the active OpenSpec change.


4 December management source: operations.ts implements feature_settings, member_app_settings, invite_manager/revoke_invitation/accept_invitation and contacts with optional legacy-compatible JSON fields. routes.ts provides safe member links and Auth return handling. ClubPortal.tsx, ContactPreferences.tsx and public App/Pages/Route implement single application, focused editors and availability/navigation. club-public projects flags/safe release gate and filters feeds; club-jobs has the narrowly scoped invitation-outreach exception. management-workflows.test.ts adds nineteen domain cases; runtime/jobs/public suites and management-browser-check.mjs exercise real handlers and both synthetic clients. The real-PostgreSQL integration suite additionally checks new manager directory indexing, grant revocation and private contact persistence. Provider acceptance and app readiness are tasks 30.8.


Resumed follow-up: operations.ts preserves alternate-contact lists during protected claim_profile, rejects collisions/combined capacity above five and repairs a removed manual primary-contact method. Three added domain regressions and the current-Auth HTTP linking fixture cover this integration. The website App/Pages use the existing 512px crest at 136px (+54.5%); styles.css and browser-smoke.mjs cover header bounds, dropdown scrolling and breakpoint boundaries. See OpenSpec 30.11–30.12.
