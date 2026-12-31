# Implementation and deployment status

## Optional shop and waiting-offer follow-up — 31 December 2026

Shared shop source is implemented behind a default-off switch: verified adult member/nonmember orders, club-only sellers, private bounded photo uploads, apparel/equipment variants/materials/optional printing, current editable prices with stale-quote checks and preserved order snapshots, CAS stock reservation, manual append-only payment/refund/correction records, fulfilment/returns, scoped history/audit and current-Auth transactional notices. See [shop guide](../../../docs/CLUB_SHOP.md), OpenSpec 35. Local website self-testing passed seller/upload/outside-buyer/price/payment/collection/disablement plus desktop/mobile accessibility. Final source **708274f** passed all four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/53033105643): 269 unit cases (240 domain / 7 website / 22 adapter), 20 setup/helper cases, types/both builds, eleven backend cases, both complete synthetic website/app browser/accessibility workflows, intercepted public calendar/shop checks and actual isolated PostgreSQL (one parent/eleven steps). Local dev-server self-testing and the isolated SQL fixtures also passed; disposable database/role were removed. The [Cloudflare website build](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/b82aad0f-fac0-4ad7-a128-82fad7d66803) succeeded. Anonymous public checks return HTTP 200 on asset `index-CBDIbx4r.js`: the calendar renders current data with valid subscription links at 390/1440px, no horizontal overflow/JS errors, and the default-off shop has no public menu/catalogue. A separate public feed read returns `text/calendar`, a valid calendar and 41 dated events. This is read-only publication evidence, not private edit/subscriber-refresh acceptance. The app still serves `index-DqsWVq3w.js`. No source test is hosted acceptance.

New waiting offers use the approved sixty minutes, capped at session start, even when historical stored hold settings are 30. Stored values and issued deadlines are not rewritten; the legacy editable control is removed. Regression cases cover fresh/legacy policy and unrelated saves.

The new migration `202612310001_club_shop.sql` creates the **private** media bucket and extends the private customer directory. Owner review/application, all-three-function and separate app deployment, live storage/mail/stock/role acceptance, seller terms and shop-specific retention/backup remain pending. The earlier public-data batch alone required no migration; do not extend that statement to the shop. No new project, owner bootstrap or payment provider is needed. The feature must remain off until these gates pass.

## Current public data implementation — 31 December 2026

The approved cleanup now uses validated public timetable/closure data for homepage hours/next session, calendar and dated structured data; live subscription links retain cancellation UIDs and describe refresh delay/legacy-subscription replacement. Prices come from the management catalogue with cents/zero/empty/error states; old public fees are removed. Policies use saved management values and reads preserve blank settings; imported suggestions remain editor drafts. Existing public contacts and source-backed news/events are retained. The holiday selector starts in the current Dublin year and derives supported years from reference data. See [the management/release guide](../../../docs/PUBLIC_TIMETABLE_MEMBERSHIP_AND_POLICIES.md), OpenSpec 34.

Local Node 22 checks passed 238 unit cases (210 domain / 7 website / 21 adapter), 20 helper cases, types/both builds and ten edge cases. Both complete synthetic clients plus the intercepted public-data browser workflow pass; the isolated SQL suite type-checks. The new public handler regression exercises a saved weekly retime, weather closure and reopening with the same ICS UID and no private data. HTTP/SQL fixtures now select eligible nonholiday sessions; all four Quality jobs, including actual SQL, passed for 1ccfc63 (run 53025884289) and the separate Cloudflare website build succeeded. Backend/app/subscriber acceptance remains owner work. No hosted account, database, function, DNS or private acceptance action was performed.

No new migration, project, secret or owner bootstrap is required. Owner release/acceptance remains 34.8; update all three functions and the app, review prior saved policy values, and test actual website/app/booking/feed/notification behavior. Existing held bookings are not deleted by closures. News/media expansion and public-contact editing remain separate; the waiting-offer source correction is recorded in section 35 above. Earlier audit findings below are historical where superseded by this source; do not mark hosted acceptance from these tests.


## Hard-coded-value audit — current findings, 31 December 2026

Reviewed main `311a7ec`. See [the full audit](../../../docs/HARDCODED_VALUES_AND_GO_LIVE_REVIEW.md) and OpenSpec section 33 for findings and proposed work, not completed implementation. Source probes confirmed: a blank privacy/policy read fills fixed Leeside values and then permits a consented application; fresh-club waiting offers last 30 rather than the approved 60 minutes; the static homepage helper reports training during the New Year's Day booking closure; date-dependent integration fixtures select that closed holiday after the prior evening session starts. Fix/review these source issues before deploying the current backend for real-member use. Existing saved data must be preserved and any policy correction explicitly audited.

[Current main Quality run 53020831480](https://github.com/tamil07/table-tennis-ireland/actions/runs/53020831480) failed edge-functions and venue-qr-database; check and both-client browser-workflows passed. Earlier ae15498 green results below remain historical. The first-future-session holiday reproduction explains the HTTP failure and is consistent with the first database booking failures; the database cascade must be rerun after fixture correction. Do not disable holiday rules/CAS checks or infer a hosted SQL/network fault from this test result.

Four local probes used only in-memory synthetic data. Offline doctor: zero failures, four local configuration warnings. Anonymous public reads returned HTTP 200 without page JavaScript errors for website asset index-BJIGZEza.js and app asset index-DqsWVq3w.js. Private backend/account/mail acceptance remains unverified. This audit changes documentation only; no application, DNS, hosted database/account, member data or provider setting was changed. Full unchanged application suites were not rerun for this review. Domain handover and all original owner acceptance gates remain open.


## Verified production-review source — 31 December 2026

Implementation **ae15498** is pushed to main. All four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/53003354891) passed against that exact source: 228 unit cases (207 domain, 6 website, 15 adapter), 20 setup/helper regressions, nine edge cases, both complete browser/accessibility workflows and actual isolated PostgreSQL. OpenSpec/whitespace validation and the focused delayed staff-response test passed. This completed CI supersedes the earlier interrupted/failing local browser attempts and the preceding menu/profile/label test failures; those attempts are not reported as passing. The platform-specific Walk-in label overflow found during review is corrected in shared styles without reducing readable text size.

The [Cloudflare website build](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/85e47ee1-0b4d-43d3-bcc0-c42b22e7835d) succeeded. Anonymous Chromium at 390px returned HTTP 200 on website asset `/assets/index-BJIGZEza.js` and stylesheet `/assets/index-6_LwoNkE.css`, without horizontal overflow or JavaScript errors. An earlier anonymous read during this review confirmed the separate app remains on `/assets/index-DqsWVq3w.js`. No hosted backend, database, account, domain, mailbox or real-member acceptance action was performed.

The record-claim/account-context corrections need all three backend functions and both clients updated, with owner acceptance; no new SQL migration or repeat bootstrap is introduced. Previously pending booking-v2 guard acceptance remains separate. Domain choice, forwarding recipient, authorized registrar/DNS/cPanel access and changeover timing still require management agreement. Use DOMAIN_CUTOVER_CHECKLIST.md for the copyable management request and PRODUCTION_READINESS.md for the remaining launch gates. Final documentation-only commits record this evidence; they do not imply another backend/app deployment or domain change.


## Production review and domain handover — 31 December 2026

The checkout was fast-forwarded through 38 owner commits to `011823b` before review. Source corrections now enforce current issuer/address/privilege and independent Auth ownership checks for player-record claims, preserve historical attribution while moving operational references, and isolate delayed workspace/Auth results by account/club. Claim-link creation is labelled accurately: no claim email is queued by that command. Imported contact-link target spacing and membership-status contrast are corrected. Membership browser tests now exercise the newer date/default and required payment-details workflow, including unpaid periods with an explicitly cleared date.

Node 22 `npm run check` passes 228 unit cases (207 domain, 6 website, 15 adapter), 20 setup/helper cases, type checks and both builds. Nine backend HTTP/jobs/public cases pass, including source Auth lookup failure/retry cases. OpenSpec and whitespace validation pass. Offline `setup:doctor`: zero failures, four expected local configuration warnings. Full both-client browser/accessibility verification and exact-source CI/publication are pending at this entry; final results must be recorded separately. Existing main `011823b` had a failing browser-workflows job; unit/edge/database jobs passed. Do not describe that baseline as a green release.

Management handover: [DOMAIN_CUTOVER_CHECKLIST.md](../../../docs/DOMAIN_CUTOVER_CHECKLIST.md) records both purchased domains, existing mail, owner-reported renewal dates, observed public DNS, requested management confirmations and the provider changeover/rollback sequence. `.ie` as primary and forwarding to club Gmail are recommendations awaiting agreement. Full remaining production gates are in [PRODUCTION_READINESS.md](../../../docs/PRODUCTION_READINESS.md), OpenSpec 31–32. No nameserver, DNS, mailbox, hosted function/database, account setting, real-member login or email was changed. The new source needs backend and both-client release plus owner acceptance; no new SQL migration or repeat bootstrap is introduced by these fixes. Previously pending booking-v2 migration acceptance remains separate.


## Resumed contact and larger-crest follow-up — 4 December 2026

The remaining contact-link integration preserves both alternate-contact lists, refuses collisions/over-capacity without dropping data, retains sign-in email, and repairs unavailable manual preferences. Three domain cases plus the actual HTTP claim regression are supplied; resumed check/edge results cover 213 unit tests (192 domain, 6 website, 15 adapter), 20 setup/helper regressions and nine edge cases. The local full runner completed check/edge and the website browser workflow, then stopped with exit 143 during the app browser workflow; that run is not reported as complete. Exact-source browser/SQL CI and publication are the remaining release gates, recorded after completion. No new SQL migration, bootstrap or hosted account operation is required.

The owner requested a 50–60% larger Leeside logo. Public home and secondary pages use the existing higher-resolution crest at 136px versus 88px (+54.5%), with adjusted header breakpoints, scrollable short-phone navigation and anchor padding. Twenty-eight local home/About width cases passed, including the 320px-wide, 568px-high menu. The national app brand stays independent. Requirements/design/tasks/owner guides are updated (30.11–30.12).



### Verified resumed release — 2415f48

Source **2415f48** is pushed to main. All four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/47380825446) passed against that exact source: 213 unit cases (192 domain, 6 website, 15 adapter), 20 setup/helper regressions, nine edge cases, both complete browser/accessibility workflows and actual isolated PostgreSQL (one parent test, ten steps). These completed CI browser checks supersede the interrupted local runner; no incomplete local run is reported as passing. OpenSpec and whitespace validation passed. Offline doctor: zero failures, four expected local configuration warnings.

The [Cloudflare website build](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/765d7f3f-87d9-4ffd-a498-b25a849c6cd7) succeeded. Anonymous Chromium checks of `/` and `/about` at 320, 390 and 1440px returned HTTP 200 on entry asset `/assets/index-xczlLlvu.js`; each rendered the existing `/icon-512.png` crest at 136px, with visible header controls inside the viewport and no JavaScript errors. Twenty-eight local home/About width cases additionally verified breakpoint boundaries and short-phone menu access. This confirms the requested +54.5% public crest increase and current header publication.

The separate app still serves `/assets/index-DqsWVq3w.js`. No hosted backend, migration, account setting, private sign-in or actual email was changed. Owner deployment of the latest backend/app and authenticated cross-device/mail acceptance remain task 30.8. The contact fix adds no SQL migration or repeat bootstrap. Follow docs/MANAGEMENT_FEATURES.md and preserve current backend redaction when changing frontend presentation.

## Six management and onboarding improvements — 4 December 2026

The six authorized source areas are supplied: Overview-only application and submitted next steps, public Open tables entry, configurable/gated app links, focused membership lists/editors, generic runtime feature switches, and email-bound management invitations plus private alternate-contact preferences. Requirements/scenarios are in club-administration, club-content, identity-and-access, membership-management and member-communications; tasks section 30 records verification and owner acceptance separately.

Local Node 22 checks passed: 210 unit cases (189 domain, 6 website, 15 adapter), 20 setup/helper regressions, types and both builds; nine edge cases and standalone database-suite type checking passed. Both full synthetic browser/accessibility workflows and the complete owner-facing verify:local run passed; the final narrow saved-field guards were additionally checked by the 210-unit/edge rerun. CI/SQL and provider publication are tracked separately below. Offline setup:doctor reports zero failures and four expected local configuration warnings. No cloud account, hosted database or email was changed.

Read [MANAGEMENT_FEATURES.md](../../../docs/MANAGEMENT_FEATURES.md) for all operations and the minimal personal-laptop release. New optional JSON fields need no new SQL migration or repeat bootstrap. Earlier booking-v2 migration acceptance is still separate. Update all three backend functions and the app; the website's embedded workspace remains until an access manager explicitly confirms the configured app release is ready. Invitation outreach uses the existing bounded email provider and is not proof of delivery. Alternate primary contact is a manual-follow-up preference, not verified Auth or an automatic email override. Hosted testing/configuration remains owner work.




Verified release **cd3dd63** is pushed to main. All four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/47377010634) passed: 210 unit cases (189 domain, 6 website, 15 adapter), 20 setup/helper regressions, nine edge cases, both complete browser/accessibility workflows and the real PostgreSQL suite (one parent test, ten steps). The added SQL step proves invite acceptance/directory indexing, current revocation, flag persistence and private alternate contacts through the actual API/CAS store. OpenSpec/whitespace and the standalone database test type-check also pass.

The [Cloudflare website build](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/1b95ca72-255b-4a81-8d34-a12afd6ce648) succeeded. Anonymous Chromium reads returned HTTP 200 on both sites and their entry assets. Website `/assets/index-E2_cmqiq.js` contains the new feature controls, invitation/contact workflows, Open tables and readiness gate. At 390 px the new Open tables heading/link are visible, the embedded sign-in is retained, no horizontal overflow occurs and no page JavaScript errors were observed. The app remains on older `/assets/index-DqsWVq3w.js`, without the new workflows. No private sign-in, hosted functions/migration/account change or actual email was performed; source publication does not complete owner acceptance 30.8.

Release order matters for new private fields: deploy the current backend before collecting invitations/alternate contacts, and retain its projections when rolling back frontend presentation. Readiness rollback returns the embedded website workspace; it is not an instruction to downgrade the API below the new private-field redaction.

## Legacy saved-state compatibility error — 4 December 2026

The owner reported `Cannot read properties of undefined (reading 'find')`; the triggering section/button was requested and has not yet been supplied. Independently reproduced the exact error by enabling bookings with a valid original pilot state missing `publicHolidays`. Historical source 3997449 confirms that the initial constructor did not contain this collection, while later timetable reconciliation assumed it existed. Earlier fresh-demo tests missed the upgrade path. This is a confirmed source compatibility defect; attributing the owner's private failure to it still needs the action or a sanitized stack/log.

`upgradeClubState` now supplies only that known missing legacy array, validates core collections/booking inventory/settings/permissions and any configured timetable, and rejects malformed explicit data with meaningful errors rather than clearing it. Server `load`, domain command/view/availability entry points and both live/synthetic adapters use the same upgrade. Existing records, closure decisions, opening hours, extra fields and revision are preserved. Reads do not persist a repair; the next normal authorized commit may save the default. No migration, reset, owner/bootstrap or service configuration change is required. Function/client deployment and original-action retry remain owner work.

Thirteen new domain and seven adapter regressions pass; final local check passed **191 unit tests** (170 domain, 6 website, 15 adapter), **20 setup/helper cases**, types and both builds. Both complete synthetic website/app browser/accessibility workflows passed. All **nine backend cases** passed with API/public/job fixtures exercising the pre-holiday shape and no-write-on-read behaviour. The real PostgreSQL integration fixture also starts in that shape and adds a read-preservation step; CI/provider evidence will be recorded after pushing. OpenSpec/whitespace checks passed. No hosted account, database or private sign-in was accessed.

Release evidence: compatibility fix **b78d922** is pushed to main. All four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/47360729585) passed, including historical-state reads and subsequent revision-checked writes against isolated PostgreSQL, plus both full browser workflows. The [Cloudflare website build](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/547cf9b8-8de8-4c82-98ea-4768a75dd3ef) succeeded. Anonymous website HTTP 200 asset `index-KEZdq6Qg.js` contains the compatibility validation/preservation code. The app remains HTTP 200 on older `index-DqsWVq3w.js`, without those guards. No functions were deployed or private action retried by this agent: owner backend/app deployment and original-error confirmation remain task 29.5. Client publication alone cannot repair a command failing inside an older backend.

## Next owner action — booking tests, 4 December 2026

The requested role-by-role checklist is saved in [TABLE_BOOKING_SETUP.md](../../../docs/TABLE_BOOKING_SETUP.md#next-action-admin-and-member-booking-test) and highlighted in README, START_HERE and DEPLOYMENT_STATUS. It covers deployment prerequisites, one admin/one test member, club application and manual membership assignment, opening timetable/holiday decisions, enabling slots, booking/duplicate refusal, pause/preservation/cancellation and re-enable. Partner/waiting/closure/check-in/notification/app-sync/permission follow-ups and a results log are included. Task **28.10 is the next owner action**, dependent on 28.9 deployment work; both remain open until live outcomes are recorded. Documentation delivery is not owner acceptance and changed no application behaviour.

## Club-wide booking switch and opening hours — 4 December 2026

The owner clarified that the weekly opening timetable should produce the dated practice sessions automatically, with confirmed holiday/club closures reflected in booking and calendar consumers. A per-club Management control now enables or pauses new bookings. Enable refreshes the next sixty days from saved hours (or the already approved five-session default for older clubs); it does not invent hours or reopen closures. Existing clubs without the optional setting remain enabled. Current access permission is required and changes are audited/revision checked.

Server rules refuse new reservations/walk-ins/waiting joins/offer acceptance/cross-session rescheduling while paused, prevent new queue offers and suppress queued offer delivery. Existing reservations and permitted cancellation, decline, check-in, staff release and within-session moves remain available. Website/app share controls and the availability policy; public JSON exposes the boolean through the existing sixty-second status/closure polling with no-store caching. The website pause banner distinguishes feature availability from hall closure. No new SQL migration is introduced by this optional JSON field. Backend and separate app deployment/hosted acceptance remain owner actions; previously pending booking-v2 migration review still applies.

Source verification passed: thirteen new domain regressions; all **171 unit tests** (157 domain, 6 website, 8 adapter), **20 setup/helper tests**, type checks and both builds; final backend checks passed **nine tests** (three HTTP suites and six feed cases). Both complete synthetic desktop/mobile browser/accessibility workflows passed, including management pause/member control gating/re-enable, membership, bookings, guardian attendance, match/privacy and coaching workflows. Focused tests also verified booking preservation and member cancellation during pause in both clients. Browser maintenance corrects stale plural booking labels, restores the existing approved family self-attendance form/navigation while preserving server-side family filtering, and shortens phone quick-link labels to Home/Tables/Check in/Inbox after measuring text overlapping neighbouring buttons. No staff permission was granted. An additional PostgreSQL integration step checks stored availability and cross-client refusal/preservation; it will be verified by the isolated CI database job. CI/provider evidence is recorded after push; local checks did not contact hosted accounts.

Decision, scope and scenarios: `specs/table-practice-booking`, `design.md`, `runtime-design.md` and tasks section 28. Detailed owner steps: [TABLE_BOOKING_SETUP.md](../../../docs/TABLE_BOOKING_SETUP.md). **No blocking product questions remain.** Importing holiday candidates still requires management's open/closed decisions; the switch does not replace that existing workflow. The broader feature switches and join-first onboarding were subsequently implemented in section 30.

OpenSpec validation and whitespace checks now pass. The three earlier normative-wording errors were corrected without changing booking behaviour: explicit precedence wording for the two superseded requirements, and SHALL wording for the existing attendance/rota scope boundary. The offline setup doctor completed with zero failures and four expected missing/private local configuration warnings; no provider action was performed.

Release evidence: **f231143** is pushed to main. All four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/47354626853) passed, including the additional PostgreSQL stored-switch test and both browser workflows. The [Cloudflare website build](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/20a45485-7502-4c5a-a290-05675348401d) succeeded. Anonymous reads returned HTTP 200; website asset `index-tF7utVC2.js` contains the Management card, both enable/pause controls and `booking_settings`. The app remains HTTP 200 on older `index-DqsWVq3w.js` without the switch. No live backend/private testing was performed. Owner deployment of the three functions and app remains necessary; website publication does not prove authoritative enforcement. The new owner acceptance matrix is in test-plan.md (A1–A9).

## Cork flag placement decision — 4 December 2026

The owner approved implementation after the initial design decision. `App.tsx` and `Pages.tsx` now put the existing `.corkbar` at the bottom edge of each public footer, below contact content, with "Cork, Ireland" beside the address. It no longer sits immediately below the header's Irish tricolour. Existing Irish tricolour locations and the crest remain; footer strips are anchored across its full width outside the padded content. No new flag asset or dependency was added. See the "Cork flag placement" decision, `specs/visual-design` and tasks section 27. Only public presentation changed; backend, migration and booking/membership rules are unaffected.

Implementation verification: `npm run check` passed on Node 22 (158 unit tests across website/domain/adapter, 20 setup/helper tests, all type checks and both builds). Local synthetic Playwright checks passed across five public pages at 1440/390/360 px in light/dark mode (30 combinations), verifying one decorative Cork strip at the footer bottom, the Irish strip at its top, label and no horizontal overflow. Home/news footer screenshots were captured and reviewed. Provider build/publication evidence is recorded separately after push. The membership guide now explains Gmail plus aliases, exact base-address spelling, email/password signup, separate browser profiles and existing SMTP/deployment boundaries without recording the owner's personal email.

Whitespace checks passed. OpenSpec validation reports three existing normative-wording errors in unchanged booking requirements: `booking-management` ("Session player-place inventory", "Pending holds and maintainer approval") and `table-practice-booking` ("Scope boundaries"). No error was reported against the new visual-design requirement.

Published footer: e961fe4 Cloudflare build succeeded; anonymous HTTP 200 browser checks at phone width on `/` and `/news` confirmed the Cork strip at the footer bottom and location label in asset `index-wjTFoCqB.js`. No backend/account change was performed. CI check/database/edge jobs passed, but the browser job exposed an existing selected-navigation contrast failure on the dark mobile home page; the same job had failed on the preceding documentation-only commit f37e57a. The selected sidebar/mobile navigation now uses the established `on-primary` foreground token instead of fixed white, with no permission or data change. The local browser rerun passed the home light/dark accessibility checks, people/membership flows and session controls, then stopped at its outdated exact "Table booking" locator; the current UI says "Table bookings". Full browser regression remains open and is not reported green. No unrelated navigation/role redesign was included in this footer change.

Owner testing follow-up: a newly authenticated alias sees "Apply to join the club" across workspace tabs because the application form is rendered outside tab panels until a club profile exists (or the profile is subscriber-only). This is one shared application, not separate requests or membership activation. Submit once, then management assigns a membership period separately. Track the onboarding placement improvement in task 25.27 rather than conflating authentication, club application and membership validity.

Updated 16 November 2026. Requirements describe the target product; this file and `tasks.md` describe what exists. A schema or synthetic screen does not complete a production feature.

## Website presentation and management usability — 17 November 2026

Requested by the owner: a more current public website and easier club management. Requirements: `specs/club-content` (modern, honest public presentation) and `specs/club-administration` (usable management workspace). Tasks: section 16. Full technical description, source map, anchors, tokens and extension notes: the "Presentation layer" section of `design.md`.

**Implemented in source (not deployed by this agent)**
- Public website (`apps/club-web`): sticky header with keyboard-operable mobile menu (previously hidden below 760px), skip link, hero with a live next-session card, ticker, bento tiles, timetable with a Today marker, source-attributed price cards, FAQ, light/dark colour schemes, reduced-motion handling, Open Graph metadata and JSON-LD built only from confirmed facts. No testimonials, photographs, counts or news were invented; missing Wix material remains honest source links.
- Management workspace (`packages/ui`): permission-aware Overview landing tab (default; deep link `#club=<id>&view=overview`), desktop sidebar / mobile scrolling navigation, design-token restyle (`--ops-*`), people search, empty states and setup hints. All existing tab names and form labels are unchanged. The workspace is shared, so the national app gets the same improvement.
- New pure helpers `nextWeeklySession` and `clubOverview` in `packages/domain/src/presentation.ts` with 9 unit tests (Dublin summer/winter time, in-progress session, Sunday-to-Monday wrap, unparseable times, permission gating, empty-club setup hints).
- No change to command rules, permissions, booking behaviour, stored data, Edge Functions or SQL. **No migration and no `deploy:backend` are needed for this work.**

**Verified locally on Node 22 (17 November 2026)**: all type checks; **109 unit tests** (101 domain including the 9 new, plus 8 adapter); **12 setup/helper tests**; both frontend builds; backend HTTP suites; and the full `npm run verify:local` browser workflows on **both** website and PWA, extended with Overview, people search and the website mobile menu at 390px, plus the existing 390/320px no-horizontal-scroll check. `openspec validate launch-cork-club-platform` passed. Screenshots of light, dark and mobile website views and the Overview tab were inspected by the agent during development. These checks did not authenticate to or change hosted accounts.

**Environment note**: use Node 22 (`.nvmrc`). Under Node 20.19 the setup tests fail with `ERR_UNKNOWN_FILE_EXTENSION` for `.ts`, which looks like a regression but is only the wrong runtime. The OpenSpec CLI ran fine through `npx --yes openspec validate` using the default Node.

**Owner steps on the personal laptop (task 16.8)**
1. Follow `docs/START_HERE.md` (Node 22, pull, `npm ci`); do not repeat bootstrap or migrations.
2. `npm run verify:local`, then `npm run deploy:club` (website) and `npm run deploy:platform` (app, for the shared workspace changes). Backend is unchanged by this work; deploy it only for the separate 16 November membership correction (task 15.8).
3. Cloudflare Git builds need the four `VITE_*` public variables set separately (task 14.4); a push alone is not deployment evidence, so check the served asset hash.
4. Review on a real phone and desktop, in light and dark mode: mobile menu, next-session card, timetable Today marker, price cards, FAQ, and the Overview tab after signing in as the owner (an empty new club should show the setup hints).
5. Record the outcome in `docs/DEPLOYMENT_STATUS.md`.

**Still open**: real photography, logo and imported news depend on source material (task 4.7); ticker pause control and a formal accessibility/contrast audit (16.9); the behaviour-neutral split of the roughly 3,200-line `ClubPortal.tsx` is deliberately deferred (16.7).

## Player and membership correction — 16 November 2026

The owner encountered a creation problem; exact screen/error confirmation remains open. Independent reproduction found the required guardian selector blocked adult player saves, the combined correction/renewal action replaced the existing period, and correction re-snapshotted edited catalogue terms. Source now shows guardians only for juniors, isolates each editor with explicit new/cancel/reset behavior, appends renewals using the existing membership command and preserves unchanged-type snapshots including retired types. Unpaid zero receipts no longer require a fictional received date. Active-period overlap, missing edit targets, repeat trials and duplicate identifiers are refused. Reactivation clears departure metadata; private-note retention also requires actual departed status.

Guardian access now requires a junior target and a non-departed adult guardian. Linked accounts/owners/responsible guardians cannot be reclassified as juniors through ordinary edits. Optional JSON account/trial/renewal fields need no SQL migration. The live profile-claim service verifies current Auth source/target ownership, refuses lookup failures and independently authenticated sources (including legacy phone-only accounts), and preserves retry behavior. No hosted setup or account change was performed. Owner backend/frontend deployment and authenticated acceptance remain required, separately from source tests. See [MEMBERSHIP_WORKFLOW.md](../../../docs/MEMBERSHIP_WORKFLOW.md) and tasks section 15; the duration-based catalogue still does not implement per-visit entitlements.

Local verification passed: all type checks, **100 unit tests** (92 domain + 8 adapter), **12 setup/helper tests**, both frontend builds, all three Deno handler checks and **three HTTP suites**. The expanded synthetic browser workflows passed on **both website and PWA**, including adult/junior creation, independent editors, unpaid periods and separate renewal history, alongside existing booking/attendance/match/privacy/mobile checks. An initial browser assertion compared rendered line breaks with DOM text; after fixing that test comparison, both workflows passed. OpenSpec validation and diff whitespace checks passed. These checks did not authenticate to or modify hosted accounts.

Correction **3f6496d** is pushed to `main`; all four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/43892027989), including real PostgreSQL integration, passed. The [Cloudflare automatic website build](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/2ab7ed07-ae69-4639-a9bd-b6bb6aeb69a8) also succeeded, superseding the earlier unresolved-build observation for this release; the old cause remains unknown. Anonymous website HTTP 200 and asset `index-CrbDP0_x.js` confirm the new renewal/junior-guardian UI is served. The app remains HTTP 200 on its older asset `index-Cb3vBNfk.js`, without these changes. Backend source was not deployed or privately tested by this agent. Owner `deploy:backend` and `deploy:platform` updates remain required, particularly for the new empty-payment-date and account-link rules; do not infer server completion from the automatic website build. See DEPLOYMENT_STATUS for details. The offline doctor reported zero failures/four local configuration warnings without provider changes.

Latest source delivery: the shared operational workspace, authenticated command API, versioned private pilot store, scheduler/email source, public feeds and personal-laptop helpers are implemented. See [runtime-design.md](runtime-design.md) for the architecture and [the owner launch guide](../../../docs/PERSONAL_LAPTOP_LAUNCH.md) for complete commands. The older standalone booking preview below is historical. Repository defaults remain synthetic, but both public deployments were observed in live mode on 12 November. Public observations and remaining owner-only verification are recorded below; local completion is distinct from authenticated hosted acceptance.

## Existing-deployment resumption — 12 November 2026

Anonymous checks confirmed HTTP 200 and live-mode sign-in screens at both the Leeside website and national app URLs. Their bundles enable live mode and reference the existing project; the website's ordinary public content request returned HTTP 200. No private sign-in, hosted mutation, email, cron or account change was performed. These observations supersede earlier claims that the app was undeployed or both public sites were still synthetic; they do not close owner acceptance.

At the start of review GitHub had only main at 1258a44 (9 November), with no newer owner commits, despite changed public deployment assets. Private environment files/account changes are not copied by Git. See [DEPLOYMENT_STATUS.md](../../../docs/DEPLOYMENT_STATUS.md) for non-secret outcomes and the remaining owner checklist; use [START_HERE.md](../../../docs/START_HERE.md) on either laptop instead of blindly repeating bootstrap/migration setup.

New source supplies an offline `setup:doctor` inventory, `setup:env -- --frontend-only` to avoid creating/rotating an existing scheduler secret, and production validation/rebuild wrappers. Production build:club/build:platform require explicit live activation, a browser-safe key and the existing pilot project URL; deploy commands rebuild through those guards. A Git build with missing live variables must fail before publication. Local check/build/browser tests retain synthetic operation. This protects the documented scripts; arbitrary custom CLI uploads are not covered.

The expanded setup suite has 12 cases (80 domain/adapter unit tests remain unchanged), covering fail-closed production entry points, wrong-project refusal, frontend-only preservation and doctor output without credentials. Full `npm run verify:local` passed: 80 unit tests, 12 setup regressions, three backend HTTP suites, both production-format local builds and both temporary browser workflows. `setup:doctor` ran without failures and correctly reported missing local maintenance settings; it performed no network/provider action. Commit **483701c** passed all four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/43267222371). Post-push anonymous checks confirmed both public URLs still returned HTTP 200 with live sign-in and no demo picker. The separate Cloudflare automatic build failed ([provider log](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/4e0fae3d-b80b-44d8-a719-974df4e6f2ad)); GitHub supplies no error text, so its cause is unverified. Existing live sites remained available. The owner must inspect build variables/commands and the actual log before retrying; this is separate from source/Quality success. Public live availability does not prove private services, sending/SMTP, Vault/cron, Git-build settings or backups have passed acceptance.

## Verification extension — 9 November 2026

The owner requested stronger unit/integration tests and minimal work on the new laptop. `npm run verify:local` now passes as a single command: all workspace type checks, **80 unit tests** (72 domain + 8 shared live-adapter), **8 isolated setup-helper tests**, both production builds, **3 backend HTTP suites** and automatic desktop/mobile browser workflows against both temporary frontend builds. Browser test servers use ephemeral loopback ports and are cleaned up; existing environment files and deployable assets are preserved by the browser stages. First-use free runtime/browser downloads and Linux OS-library prerequisites are documented in [TESTING.md](../../../docs/TESTING.md).

A separate isolated PostgreSQL 17 integration test also passed locally: **one suite with six steps**, using the actual API/domain commands and SQL commit guards, with explicit local Auth/PostgREST adapters. It verifies competing same-place requests, idempotent retry, cross-channel approval visibility, permission revocation, unrelated/wrong club isolation and database read/duplicate-place denial. SQL permission tests and the generated migration bundle applied twice also passed. Hosted Supabase was not contacted. The extended CI includes all these layers and repeated migration/bootstrap checks. Its initial runs passed unit/setup/build, backend and PostgreSQL jobs but the browser launcher missed Vite URLs with coloured port numbers in CI. The parser now strips terminal control sequences, with a dedicated regression test and an explicit CI=true local browser run. Browser assertions also await UI state and emit scoped synthetic failure diagnostics. Corrected commit **fb07828** passed all four jobs in [Quality run 42616047886](https://github.com/tamil07/table-tennis-ireland/actions/runs/42616047886): check, edge-functions, venue-qr-database and browser-workflows.

Two handover fixes accompany these tests: generated server settings now include both localhost and 127.0.0.1 on ports 4173/4174, and bootstrap rejects noncanonical owner UUIDs. Existing private files remain preserved; owners with older files must add missing exact origins before uploading secrets. The shared client uses the standard Vite environment API so adapter tests reliably exercise explicit live/synthetic activation. No new cloud account, local database or paid coding-agent subscription is required for the local verification command.

## Supabase handover: office laptop blocked

The owner confirms that Supabase database connections are blocked from their office laptop. The observed CLI failure is a timeout connecting to the hosted PostgreSQL pooler while initializing a temporary login role. This is an environment/connectivity blocker, not evidence that the project, frontend build or migration SQL is defective. No firewall bypass or office-network change is part of this work.

The hosted project already exists: organization **TT Clubs Ireland**, project **ttclubs**, reference **mkxqrkqwpvjtkjfjjckm**, region **eu-north-1 (Stockholm)**. Office-laptop hosted migration/connection actions remain paused. The owner has progressed public deployment from the personal laptop; migration and private-service outcomes still need confirmation in DEPLOYMENT_STATUS.md. Never record database passwords, access tokens or service-role keys in OpenSpec, source code or build output.

Supabase is the proposed shared authentication, PostgreSQL and authorization service. It is needed for verified player/parent accounts, guardian relationships, current club permissions, persistent memberships, attendance, shared table availability, concurrent booking protection, match/tournament records and notification scheduling. Email transport also requires a configured delivery provider; creating Supabase alone does not send the application's reminders.

Cloudflare serves frontend assets independently. Synthetic mode does not synchronize devices or provide real authentication; live-mode source now uses the shared command API/store and current server permissions. The old normalized QR RPCs remain legacy source; the new portal has its own canonical QR command flow. No hosted migration or private live backend test has been performed by this agent during the office-laptop work; the public reader availability observed above is limited evidence.

### Personal-laptop handover sequence

1. Pull the latest `main`, select Node 22 and install dependencies with `npm ci`. Use synthetic test records only.
2. Sign into the Supabase CLI with the owner's account and link project `mkxqrkqwpvjtkjfjjckm`. Do not create a duplicate project or reset the hosted database.
3. From a permitted personal connection, run `npx supabase db push --remote --dry-run`. The previously installed CLI requires `--remote` to target the linked project. Check `--help` if the installed CLI changes; never assume a local reset command is safe for hosted use.
4. Review the proposed migration list and database/schema state before running `npx supabase db push --remote`. Apply repository migrations only; `supabase/tests/plain_postgres_auth_fixture.sql` is a local CI fixture, not a hosted migration. If the pooler still times out, stop and diagnose connectivity separately rather than retrying writes blindly.
5. Configure environment variables privately, exact Auth site/redirect URLs, and synthetic users, profiles, club permissions and guardian relationships. The earlier local frontend configuration may not exist on the personal laptop.
6. Follow the launch guide to deploy functions, bootstrap the owner, set exact origins/callbacks and deploy both frontends. Complete the listed smoke tests and email/backup configuration before real member/child import. No additional application coding is required to exercise the supplied core workflows; any remaining advanced product gaps remain explicitly listed in tasks.md.

## Capability reconciliation

| Capability | Repository delivery | Remaining implementation / live acceptance |
| --- | --- | --- |
| Identity and access | Email/password, signup/verification, recovery, magic links, Google linking, optional phone code/linking; current grants/guardians; audited offline-profile claim; My Clubs directory | Provider/redirect configuration and hosted acceptance; SMS remains off by default |
| Club content | Source-backed sections and Wix links; editable plain-text publishing and safe public JSON/RSS/calendar source | Historical Wix media/documents/archive import; hosted public-content acceptance |
| Membership management | Runtime catalogue/retirement, manual periods and additional payment corrections, optional receipts, trials/extensions and consent | Hosted permissions, mail and real-data acceptance |
| Booking management | Shared portal/commands; four-place/full-session rules, guardian requests, holds/approval/moves/releases; specific table resources, programme publishing and hall closures; SQL uniqueness/CAS guards | Hosted concurrency/cross-device tests, load/egress acceptance and production configuration |
| Member communications | In-app queue, recipient/renewal/guardian checks, expiry/trial/booking/review scheduling, Resend worker with leases/idempotency/retry limits and global budget | Sender/domain/API credentials, Auth SMTP, cron/Vault configuration and actual delivery tests |
| Attendance tracking | Direct app/rotating QR, guardian selection, explicit presence, Not attending, membership follow-up, corrections, ranged reports and exports | Real-device/hosted acceptance; NFC/kiosk hardware is parked |
| Match records | Singles/doubles/guests, game validation, drafts/incomplete, opponent/coach review, five-day inaction job, duplicate warning/fixture reuse | Hosted review/deadline acceptance; corrections invalidate dependent played results for explicit resolution |
| Tournament management | Internal leagues/knockouts, editable draft teams/seeding, points/tie-breaks/byes/progression, delegation/check-in; external events and private proposals | Advanced post-start structure changes and broader load/acceptance cases remain tracked |
| Tournament reflections | Participant/guardian private tags/notes/revisions, external reported provenance, event/date grouped coaching counts | Hosted privacy acceptance; selected-player/group/team filters and matching drill-down exist |
| Player development | Restricted coach notes, assessments/goals and distinct coach/family sign-off | Hosted visibility/acceptance and retention purpose review |
| Club administration | Runtime scoped grants, shared work, policy editing, permitted exports, audit and approved retention source | Full governance/retention decisions, encrypted off-site backup/restore and operational monitoring |
| Deployment and handover | Fresh CLI login/link, environment, migration bundle, function staging/deploy, owner bootstrap, schedule and independent app Worker config | Owner performs account-required commands and live checks from personal laptop |

## Shared session booking flow

```mermaid
flowchart LR
  Player[Player or guardian] --> Request[Request one full-session place]
  Request --> Pending[Pending hold]
  Pending --> Decision{Maintainer decision}
  Decision -->|Approve| Confirmed[Confirmed place]
  Decision -->|Decline| Free[Place available]
  Pending -->|Timeout or withdrawal| Free
  Confirmed -->|Cancel or release| Free
  Confirmed -->|Move to free place| Confirmed
  Arrival[Separate QR or app arrival] --> Attendance[Attendance record]
```

Synthetic mode runs these transitions locally. Live-mode source applies the same rules through the authorized command API with database revision/uniqueness checks, independent attendance and queued notifications. Hosted behavior still requires owner deployment and acceptance.

The supplied `Leeside Table Booking.html` is a design reference, not a Claude runtime dependency. `ClubPortal.tsx` now replaces the standalone `SessionBookingDemo.tsx` in both entry points. Shared booking rules remain in `session-booking.ts` and the broader command service is `operations.ts`.

The approved unit is **one player place for a whole session**, with **four places per table** and **one active pending/confirmed place per player per session**. Parents can request separate places for linked children. Preview roles support request, approve/decline, cancellation, staff moves/releases and per-session reservable/coaching/walk-in/closed allocations. Attendance remains independent. Staff can explicitly release a no-show's place; no automatic no-show detection is claimed.

Synthetic people/tables are demonstration defaults, not confirmed physical inventory. The real bootstrap starts empty; managers configure sessions/tables, holds/cancellation and membership policy using the supplied forms. The earlier hourly whole-table model is superseded. The old normalized `bookings` table is not the active command-store inventory.

## Local verification — 7 November 2026

- `npm run check`: all workspace type checks, **72 domain tests across four files**, both production builds and PWA generation passed on Node 22. Tests cover booking/permission/guardian/idempotency/privacy, bracket corrections, email suppression and audit behavior.
- Prepared canonical function-local rules, then Deno checked all three handlers; **three local HTTP integration tests** passed for authenticated API, scheduler/provider-budget behavior and public feed privacy. Fake local services/provider interception were used; no real email was sent.
- Fresh isolated PostgreSQL 17: all three migrations applied through the generated SQL-Editor bundle; `runtime.sql` and legacy `venue_qr.sql` passed. Reapplying the migration bundle and fake-owner bootstrap preserved existing data. No hosted database was contacted. The installed CLI help confirms multi-function deployment with `--use-api` (HTTP bundling, no Docker).
- Synthetic Chromium desktop/mobile walkthrough passed against **both website and national app entry points** catalogue creation, guardian booking, maintainer approval, attendance/report, scoring, reflection privacy, opponent review and coach aggregation; 390px and 320px checks found no horizontal overflow.
- Frontend environment checks rejected a fake server key and an unexpected VITE variable. OpenSpec validation and `git diff --check` passed.
- Dependency audit after compatible updates: **0 high/critical**, **4 moderate and 2 low** in the PWA/Workbox build dependency chain. These remain a tracked release review, not a clean-audit claim. No disruptive forced major upgrade was applied.

Edge CI now selects `supabase/functions/deno.json` explicitly with automatic npm dependency resolution, avoiding a dependency on preinstalled frontend node_modules. All handlers also type-checked in a clean temporary tree; local HTTP tests passed with that standalone config. The initial main build/database CI jobs passed while Edge CI failed; the standalone dependency fix is pushed in **0988b32**. [GitHub Quality run 42427039296](https://github.com/tamil07/table-tennis-ireland/actions/runs/42427039296) passed all three jobs: check, edge-functions and venue-qr-database. GitHub denied the earlier full-log download, so no unobserved error text is asserted.

These are local/synthetic checks, not actual Supabase configuration, native Safari/Android testing, distributed load acceptance, backup restoration or production email verification.

## Source delivery and public deployment

Implementation commit **`2577059`** is pushed to `main`. The Cloudflare website serves its new synthetic operational portal at https://table-tennis-ireland.ttclubsie.workers.dev. All four served asset hashes match the local production build exactly; root/assets and SPA fallback checks passed. The same browser workflow passed on the deployed website, using fake browser-local data only. This is **not** hosted backend acceptance. The separate app public URL was subsequently observed on 12 November; authenticated acceptance and source-version mapping remain owner checks.

## Release gates and deferred scope

Historical standalone-preview delivery `ef10b50` is pushed to main. The website deployment was verified using matching JS/CSS hashes, SPA response and a live mobile synthetic request/approval walkthrough. Local checks passed 21 tests, all workspace type checks, both builds and OpenSpec validation. See `docs/CLOUDFLARE_DEPLOYMENT_PLAN.md` for asset evidence. This verifies the preview, not the remaining live product.

Hosted setup is one dependency, not the only remaining work. Production requires tested RLS/permissions, shared transactional services, authenticated email delivery, backups/restoration, safeguarding/privacy configuration and end-to-end acceptance. Do not advertise real bookings or import private live records into a synthetic demo.

For another coding agent, root `AGENTS.md` provides the required reading order, approved decisions, code locations, ordered implementation streams, test/deployment commands and reporting rules. It links this status record rather than maintaining an unrelated competing task list. Public website copy identifies the preview; infrastructure credentials and developer task details belong in repository documentation, not visitor account flows.

NFC hardware purchases and broad pilot recruitment stay parked. Native iOS/Android store releases follow the PWA pilot. Website repository extraction is reviewed only after at least one live year and three or more clubs. See `tasks.md` for the full outstanding implementation checklist and `docs/ACCOUNT_SETUP_README.md` for owner account actions.

## Personal-laptop hosted launch — 10 November 2026

Recorded from the owner's personal laptop session. Secrets, tokens, passwords and private environment values are intentionally excluded; they live only in ignored local files or provider secret stores.

Completed against the hosted project `ttclubs` (`mkxqrkqwpvjtkjfjjckm`, eu-north-1, production), each after explicit owner approval:

- **Database:** all three repository migrations applied (`202610030001_initial_platform`, `202610250001_venue_qr`, `202611080001_club_runtime`). Remote migration history matches the local files.
- **Server secrets:** four application secrets set (`APP_URL`, `APP_ORIGINS`, `CLUB_JOB_TOKEN`, `EMAIL_REPLY_TO`). Transactional email provider secrets are not yet set.
- **Backend functions:** `club-api`, `club-jobs` and `club-public` deployed and active. `club-api` validates the bearer token through Supabase Auth; `club-jobs` requires the job token.
- **Owner access:** Supabase Auth user for `leesidettie@gmail.com` created and confirmed by the owner. The Leeside club owner was bootstrapped with that user's ID; the club record (`leeside`, join code `LEESIDE`) is active.
- **Live mode and frontends:** `VITE_ENABLE_LIVE=true` set in both app builds. Website Worker `table-tennis-ireland` and app Worker `ttclubs-app` deployed; both respond HTTP 200 at their workers.dev URLs.

Deployment notes:

- Hosted operations were run through the Supabase CLI and Wrangler OAuth login on the owner's account. Several CLI commands required an explicit confirmation flag because they ran in agent mode; each was approved by the owner first.
- An initial Cloudflare deploy failed because the stored API token lacked Workers write permission. It was resolved by a Wrangler browser login using the platform Cloudflare account; the stored token file is no longer required and should be deleted and revoked.

Still pending before real member use:

- Supabase Auth Site URL and redirect URLs must be set to the deployed app and website origins (dashboard step).
- Owner smoke test from the launch guide has not been run.
- Cloudflare Git build variables (`VITE_ENABLE_LIVE`, `VITE_ENABLE_PHONE_LOGIN`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) must be set so later Git-triggered builds stay in live mode.
- Email delivery (transactional provider, verified sending domain, Supabase Auth SMTP), the scheduled job SQL, backups and restore testing remain open, as recorded in `tasks.md` 10.3–10.4.

Live launch checklist: the complete list of remaining owner actions and code refinements, with task numbers, is in `tasks.md` section 14 (14A required before inviting members; 13B email and scheduling; 13C before real member or junior data; 13D code refinements; 13E deferred).

## Owner access and first login — 11 November 2026

Recorded from the owner's report; the assistant did not verify the dashboard or inbox directly.

- Supabase Auth Site URL set to the app origin and redirect URLs set for the app and website origins (task 14.1).
- Password recovery tested for `leesidettie@gmail.com`: the reset link returned to the app origin, the password was changed, and sign-in with the new password succeeded (task 14.3).
- The app's sign-in page is the live-mode sign-in. Google sign-in is not configured (auth settings show Google disabled), so the owner signs in with email and password.
- The owner's signed-in view lists every section (Table booking, People & memberships, Attendance, Sessions & hall, Matches, Tournaments, Coaching, Messages, Management). All are empty because the club has no data yet. The owner role has all club permissions in the domain rules, so this is expected rather than a permissions fault.

Still open: the owner smoke test (14.2), the Cloudflare build variables (14.4), and deleting the local Cloudflare token file and revoking the shared token (14.5). Email delivery, backups and the remaining items are listed in tasks.md section 13.

## Visual design direction — 16 November 2026

The current portal styling is not accepted as the final design. Task section 17 in tasks.md and the visual-design capability spec set the new direction: one token system shared by both sites, Tailwind CSS as the styling foundation, independent per-application stylesheets, a common application shell and responsive layouts, accessible forms, and owner screenshot review before each visual release. The member name fields (task 14.26) are included in the people and membership screens rebuild.

## Growth plan — 17 November 2026

The plan for offering the platform to other clubs on a paid basis is recorded in `openspec/changes/grow-to-paying-clubs/`. It is phased with explicit gates. Phase 0 depends on finishing the Leeside launch tasks in section 14 of tasks.md. The styling decision is separate and does not gate the growth plan.

## Tailwind foundation — 17 November 2026

Tailwind CSS 4.3.4 and @tailwindcss/vite 4.3.4 are pinned exactly (4.3.5 excluded by the two-week rule). The shared stylesheet packages/ui/src/tailwind.css defines the existing palette as theme colours and omits Tailwind's reset styles. Both apps load it and their Vite configs include the plugin. No screen uses the utilities yet, so the visual appearance is unchanged. Migrating screens is the next slice; it needs owner screenshot review (task 17.9) before any visual release.

## Revisit before the next public website deploy (recorded 21 November 2026)

- The public website still embeds the member workspace under "Members & bookings" and has no Member sign-in button that goes to the app. Decide and build tasks 22.1 to 22.3 (the app address setting, the header sign-in button, and the link section) before the next public website deploy, or record the reason to keep the embedded workspace.
- The membership fixes (entitlement choice, retire warning, overlap hint) are not yet built.

## Deployments (21 November 2026)
- Website: pushed to GitHub `05db2d2` and deployed as version 2c4a1c76. Contains the closure notice and sharing, the Wix news, event archive, about and policies pages, the redirect file, and the rally fix.
- Member app: deployed earlier the same day (version 0488d8c7); the membership fixes are not yet built.
- Backend: deployed by the owner after the date-of-birth and phone rules. The holiday import and closure publication changes are in the code and need a backend deploy before they are used live.


## UX review pass (30 November 2026)

A review of the website and the member workspace against WCAG 2.2 AA, the visual-design spec and common booking/admin patterns is recorded as tasks section 25, with what was done and what remains. CI was red on `main` after the v2 booking change because two tests still used the removed approval step; commit 319378f fixed the tests (no rule or SQL change) and all four GitHub jobs passed. The Cloudflare Workers Build for that commit failed while the live site kept the previous release; the cause is only visible in the Cloudflare dashboard (task 25.23). The backend deploys for v2 booking and the timetable (23.15, 24.9) are still owner actions, and the live website already serves that UI (task 25.24).

## Booking redesign and workspace pass (1 December 2026)

Live on the website (commits 319378f–2af3e2a; each push passed GitHub Quality and Workers Builds, and the served bundle was checked): the board's floor-plan booking screen with day chips, a text legend, tap-to-book in a native modal dialog, cancellation deadline before confirming, "Add to calendar", "My bookings" across sessions, the waiting list, walk-ins, a staff session desk with check-in and no-show release, a free-place reschedule picker, accessible dialogs replacing browser prompts, a shared light/dark token system with a button hierarchy, toasts and 44 px touch targets, a phone menu, a click-to-load map, opening-hours structured data and event detail pages. Automated axe checks (WCAG 2.2 A/AA) run on every workspace area in light and dark schemes.

Needs the owner's backend deploy before it affects live data: v2 booking rules and the timetable (23.15, 24.9), the commit-guard migration `202612010001_booking_v2_guard.sql` (23.11, review then apply), the partner-name and date-of-birth privacy rules in `clubView` (25.26, 18.5), and the Atom feed (`club-public`). The app Worker is not built from Git (25.25). Still open in source: the `ClubPortal.tsx` split (25.21; an older attempt is parked in a local git stash and is out of date), shared layout components (17.4), the website token rebuild (17.7) and lint enforcement (1.2). The formerly missing 25.14/5.3/9.7 source is now supplied in section 30; live release remains separate.

## Receipt correction follow-up — 31 December 2026

Post-release financial review found that reversing a mistyped amount still blocked reuse of its real external reference. Duplicate checks now consider active entries: staff can reverse/re-record the corrected amount while retaining all originals; another active use remains refused. Domain and actual-handler regressions cover this; no new migration or provider/account setting is required beyond the pending shop release. After a failing regression, 240 domain cases and eleven backend cases passed locally, including actual HTTP reversal/replacement. Correction source 708274f passed all four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/53033105643) and its separate Cloudflare website build. Final total is 269 unit cases, twenty setup/helper and eleven backend cases; both clients/public browser and actual SQL pass. Backend/app/private acceptance remains owner work.
