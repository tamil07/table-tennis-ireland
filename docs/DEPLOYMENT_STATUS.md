# Deployment status and owner follow-up

## Optional shop and waiting-offer follow-up — 31 December 2026

Shared shop source is implemented behind a default-off switch: verified adult member/nonmember orders, club-only sellers, private bounded photo uploads, apparel/equipment variants/materials/optional printing, current editable prices with stale-quote checks and preserved order snapshots, CAS stock reservation, manual append-only payment/refund/correction records, fulfilment/returns, scoped history/audit and current-Auth transactional notices. See [shop guide](CLUB_SHOP.md), OpenSpec 35. Local website self-testing passed seller/upload/outside-buyer/price/payment/collection/disablement plus desktop/mobile accessibility. Final source **708274f** passed all four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/53033105643): 269 unit cases (240 domain / 7 website / 22 adapter), 20 setup/helper cases, types/both builds, eleven backend cases, both complete synthetic website/app browser/accessibility workflows, intercepted public calendar/shop checks and actual isolated PostgreSQL (one parent/eleven steps). Local dev-server self-testing and the isolated SQL fixtures also passed; disposable database/role were removed. The [Cloudflare website build](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/b82aad0f-fac0-4ad7-a128-82fad7d66803) succeeded. Anonymous public checks return HTTP 200 on asset `index-CBDIbx4r.js`: the calendar renders current data with valid subscription links at 390/1440px, no horizontal overflow/JS errors, and the default-off shop has no public menu/catalogue. A separate public feed read returns `text/calendar`, a valid calendar and 41 dated events. This is read-only publication evidence, not private edit/subscriber-refresh acceptance. The app still serves `index-DqsWVq3w.js`. No source test is hosted acceptance.

New waiting offers use the approved sixty minutes, capped at session start, even when historical stored hold settings are 30. Stored values and issued deadlines are not rewritten; the legacy editable control is removed. Regression cases cover fresh/legacy policy and unrelated saves.

The new migration `202612310001_club_shop.sql` creates the **private** media bucket and extends the private customer directory. Owner review/application, all-three-function and separate app deployment, live storage/mail/stock/role acceptance, seller terms and shop-specific retention/backup remain pending. The earlier public-data batch alone required no migration; do not extend that statement to the shop. No new project, owner bootstrap or payment provider is needed. The feature must remain off until these gates pass.

## Current public data implementation — 31 December 2026

The approved cleanup now uses validated public timetable/closure data for homepage hours/next session, calendar and dated structured data; live subscription links retain cancellation UIDs and describe refresh delay/legacy-subscription replacement. Prices come from the management catalogue with cents/zero/empty/error states; old public fees are removed. Policies use saved management values and reads preserve blank settings; imported suggestions remain editor drafts. Existing public contacts and source-backed news/events are retained. The holiday selector starts in the current Dublin year and derives supported years from reference data. See [the management/release guide](PUBLIC_TIMETABLE_MEMBERSHIP_AND_POLICIES.md), OpenSpec 34.

Local Node 22 checks passed 238 unit cases (210 domain / 7 website / 21 adapter), 20 helper cases, types/both builds and ten edge cases. Both complete synthetic clients plus the intercepted public-data browser workflow pass; the isolated SQL suite type-checks. The new public handler regression exercises a saved weekly retime, weather closure and reopening with the same ICS UID and no private data. HTTP/SQL fixtures now select eligible nonholiday sessions; all four Quality jobs, including actual SQL, passed for 1ccfc63 (run 53025884289) and the separate Cloudflare website build succeeded. Backend/app/subscriber acceptance remains owner work. No hosted account, database, function, DNS or private acceptance action was performed.

No new migration, project, secret or owner bootstrap is required. Owner release/acceptance remains 34.8; update all three functions and the app, review prior saved policy values, and test actual website/app/booking/feed/notification behavior. Existing held bookings are not deleted by closures. News/media expansion and public-contact editing remain separate; the waiting-offer source correction is recorded in section 35 above. Earlier audit findings below are historical where superseded by this source; do not mark hosted acceptance from these tests.


## Hard-coded-value audit — current findings, 31 December 2026

Reviewed main `311a7ec`. See [the full audit](HARDCODED_VALUES_AND_GO_LIVE_REVIEW.md) and OpenSpec section 33 for findings and proposed work, not completed implementation. Source probes confirmed: a blank privacy/policy read fills fixed Leeside values and then permits a consented application; fresh-club waiting offers last 30 rather than the approved 60 minutes; the static homepage helper reports training during the New Year's Day booking closure; date-dependent integration fixtures select that closed holiday after the prior evening session starts. Fix/review these source issues before deploying the current backend for real-member use. Existing saved data must be preserved and any policy correction explicitly audited.

[Current main Quality run 53020831480](https://github.com/tamil07/table-tennis-ireland/actions/runs/53020831480) failed edge-functions and venue-qr-database; check and both-client browser-workflows passed. Earlier ae15498 green results below remain historical. The first-future-session holiday reproduction explains the HTTP failure and is consistent with the first database booking failures; the database cascade must be rerun after fixture correction. Do not disable holiday rules/CAS checks or infer a hosted SQL/network fault from this test result.

Four local probes used only in-memory synthetic data. Offline doctor: zero failures, four local configuration warnings. Anonymous public reads returned HTTP 200 without page JavaScript errors for website asset index-BJIGZEza.js and app asset index-DqsWVq3w.js. Private backend/account/mail acceptance remains unverified. This audit changes documentation only; no application, DNS, hosted database/account, member data or provider setting was changed. Full unchanged application suites were not rerun for this review. Domain handover and all original owner acceptance gates remain open.


## Verified production-review source — 31 December 2026

Implementation **ae15498** is pushed to main. All four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/53003354891) passed against that exact source: 228 unit cases (207 domain, 6 website, 15 adapter), 20 setup/helper regressions, nine edge cases, both complete browser/accessibility workflows and actual isolated PostgreSQL. OpenSpec/whitespace validation and the focused delayed staff-response test passed. This completed CI supersedes the earlier interrupted/failing local browser attempts and the preceding menu/profile/label test failures; those attempts are not reported as passing. The platform-specific Walk-in label overflow found during review is corrected in shared styles without reducing readable text size.

The [Cloudflare website build](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/85e47ee1-0b4d-43d3-bcc0-c42b22e7835d) succeeded. Anonymous Chromium at 390px returned HTTP 200 on website asset `/assets/index-BJIGZEza.js` and stylesheet `/assets/index-6_LwoNkE.css`, without horizontal overflow or JavaScript errors. An earlier anonymous read during this review confirmed the separate app remains on `/assets/index-DqsWVq3w.js`. No hosted backend, database, account, domain, mailbox or real-member acceptance action was performed.

The record-claim/account-context corrections need all three backend functions and both clients updated, with owner acceptance; no new SQL migration or repeat bootstrap is introduced. Previously pending booking-v2 guard acceptance remains separate. Domain choice, forwarding recipient, authorized registrar/DNS/cPanel access and changeover timing still require management agreement. Use DOMAIN_CUTOVER_CHECKLIST.md for the copyable management request and PRODUCTION_READINESS.md for the remaining launch gates. Final documentation-only commits record this evidence; they do not imply another backend/app deployment or domain change.


## Production review and domain handover — 31 December 2026

The checkout was fast-forwarded through 38 owner commits to `011823b` before review. Source corrections now enforce current issuer/address/privilege and independent Auth ownership checks for player-record claims, preserve historical attribution while moving operational references, and isolate delayed workspace/Auth results by account/club. Claim-link creation is labelled accurately: no claim email is queued by that command. Imported contact-link target spacing and membership-status contrast are corrected. Membership browser tests now exercise the newer date/default and required payment-details workflow, including unpaid periods with an explicitly cleared date.

Node 22 `npm run check` passes 228 unit cases (207 domain, 6 website, 15 adapter), 20 setup/helper cases, type checks and both builds. Nine backend HTTP/jobs/public cases pass, including source Auth lookup failure/retry cases. OpenSpec and whitespace validation pass. Offline `setup:doctor`: zero failures, four expected local configuration warnings. Full both-client browser/accessibility verification and exact-source CI/publication are pending at this entry; final results must be recorded separately. Existing main `011823b` had a failing browser-workflows job; unit/edge/database jobs passed. Do not describe that baseline as a green release.

Management handover: [DOMAIN_CUTOVER_CHECKLIST.md](DOMAIN_CUTOVER_CHECKLIST.md) records both purchased domains, existing mail, owner-reported renewal dates, observed public DNS, requested management confirmations and the provider changeover/rollback sequence. `.ie` as primary and forwarding to club Gmail are recommendations awaiting agreement. Full remaining production gates are in [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md), OpenSpec 31–32. No nameserver, DNS, mailbox, hosted function/database, account setting, real-member login or email was changed. The new source needs backend and both-client release plus owner acceptance; no new SQL migration or repeat bootstrap is introduced by these fixes. Previously pending booking-v2 migration acceptance remains separate.


## Resumed follow-up — 4 December 2026

Source now preserves alternate contacts during verified history linking, refuses contact collisions/over-capacity and repairs an unavailable manual preference. The owner-requested Leeside crest increase is 88px to 136px (+54.5%) on public pages, using the existing higher-resolution image and responsive navigation. Twenty-eight local home/About layout cases passed. Resumed unit/helper/backend verification and final browser/CI/publication outcomes are tracked in OpenSpec 30.11–30.12. All hosted backend/app/private acceptance boundaries below still apply; no new SQL migration or repeat bootstrap is introduced.



### Verified resumed release — 2415f48

Source **2415f48** is pushed to main. All four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/47380825446) passed against that exact source: 213 unit cases (192 domain, 6 website, 15 adapter), 20 setup/helper regressions, nine edge cases, both complete browser/accessibility workflows and actual isolated PostgreSQL (one parent test, ten steps). These completed CI browser checks supersede the interrupted local runner; no incomplete local run is reported as passing. OpenSpec and whitespace validation passed. Offline doctor: zero failures, four expected local configuration warnings.

The [Cloudflare website build](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/765d7f3f-87d9-4ffd-a498-b25a849c6cd7) succeeded. Anonymous Chromium checks of `/` and `/about` at 320, 390 and 1440px returned HTTP 200 on entry asset `/assets/index-xczlLlvu.js`; each rendered the existing `/icon-512.png` crest at 136px, with visible header controls inside the viewport and no JavaScript errors. Twenty-eight local home/About width cases additionally verified breakpoint boundaries and short-phone menu access. This confirms the requested +54.5% public crest increase and current header publication.

The separate app still serves `/assets/index-DqsWVq3w.js`. No hosted backend, migration, account setting, private sign-in or actual email was changed. Owner deployment of the latest backend/app and authenticated cross-device/mail acceptance remain task 30.8. The contact fix adds no SQL migration or repeat bootstrap. Follow docs/MANAGEMENT_FEATURES.md and preserve current backend redaction when changing frontend presentation.

Latest management/onboarding source: [MANAGEMENT_FEATURES.md](MANAGEMENT_FEATURES.md). Update backend and app before enabling app redirection; optional JSON additions require no new SQL migration or owner bootstrap. Hosted acceptance remains pending (OpenSpec section 30).

## Six management/onboarding improvements — source verification, 4 December 2026

The new guide covers Overview-only applications, Open tables, release-gated member-app navigation, focused membership administration, runtime switches and management invitations/private alternate contacts. Node 22 checks passed 210 unit tests, 20 setup/helper regressions, types/both builds and nine backend cases; the isolated PostgreSQL integration file type-checks. Both full synthetic browser clients and verify:local passed; final saved-field validation additionally passed the 210-unit/edge checks. Final CI/provider evidence is recorded below. The new SQL integration step checks invite acceptance/directory indexing, revocation, flag persistence and private contacts; actual isolated execution is a CI gate.

No hosted functions, database migrations, account settings, private sign-ins or emails were changed. The separate app Worker and backend must be updated by the owner. App readiness defaults off, retaining the embedded website workspace until the updated app/backend are tested. No new SQL migration or repeat owner bootstrap is introduced; earlier booking-v2 guard acceptance remains separate. Current retention/backup/privacy review remains open and includes the new contact/invitation history.



Verified release **cd3dd63** is pushed to main. All four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/47377010634) passed: 210 unit cases (189 domain, 6 website, 15 adapter), 20 setup/helper regressions, nine edge cases, both complete browser/accessibility workflows and the real PostgreSQL suite (one parent test, ten steps). The added SQL step proves invite acceptance/directory indexing, current revocation, flag persistence and private alternate contacts through the actual API/CAS store. OpenSpec/whitespace and the standalone database test type-check also pass.

The [Cloudflare website build](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/1b95ca72-255b-4a81-8d34-a12afd6ce648) succeeded. Anonymous Chromium reads returned HTTP 200 on both sites and their entry assets. Website `/assets/index-E2_cmqiq.js` contains the new feature controls, invitation/contact workflows, Open tables and readiness gate. At 390 px the new Open tables heading/link are visible, the embedded sign-in is retained, no horizontal overflow occurs and no page JavaScript errors were observed. The app remains on older `/assets/index-DqsWVq3w.js`, without the new workflows. No private sign-in, hosted functions/migration/account change or actual email was performed; source publication does not complete owner acceptance 30.8.

Release order matters for new private fields: deploy the current backend before collecting invitations/alternate contacts, and retain its projections when rolling back frontend presentation. Readiness rollback returns the embedded website workspace; it is not an instruction to downgrade the API below the new private-field redaction.

## Reported undefined-find error — 4 December 2026

The owner's exact triggering action is pending clarification. Source tests reproduced the error when enabling bookings against the original pilot JSON without `publicHolidays`. The new non-destructive compatibility layer supports that older shape across backend reads, domain rules and client responses; it preserves existing records/revision and never writes during reads. Malformed configured data is rejected rather than reset. Local checks passed 191 unit tests, 20 setup/helper tests, types/both builds and both complete synthetic browser/accessibility workflows; final backend/CI/publication evidence is recorded below after verification.

Verified release **b78d922**: all four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/47360729585) passed, including the legacy-state PostgreSQL case, API/jobs/public regressions and full website/app browser workflows. Nine local backend cases also passed. [Cloudflare website build 547cf9b8-8de8-4c82-98ea-4768a75dd3ef](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/547cf9b8-8de8-4c82-98ea-4768a75dd3ef) succeeded. Public website asset `/assets/index-KEZdq6Qg.js` returned HTTP 200 and contains the compatibility/preservation checks. The app still serves HTTP 200 asset `/assets/index-DqsWVq3w.js` without them. These are source/public-asset observations; backend deployment and original private-action retry remain owner work (29.5).

Owner action: pull/deploy the corrected backend and separate app, reload the website and retry the original action before continuing [booking tests](TABLE_BOOKING_SETUP.md#next-action-admin-and-member-booking-test). No new migration/reset/bootstrap is needed for this fix. Existing booking-v2 migration acceptance is separate. No private hosted diagnosis or repair has been performed; if the same error remains, provide the section/button and sanitized error/log without credentials or member records.

**Next owner action:** execute the [admin-and-member booking test checklist](TABLE_BOOKING_SETUP.md#next-action-admin-and-member-booking-test), beginning with its deployment/migration prerequisites. Status: pending owner execution. Record live outcomes here and update OpenSpec 28.9/28.10 only when verified; creating the checklist does not establish acceptance.

## Club-wide table booking switch — 4 December 2026

Source now provides **Management → Table booking availability → Enable table bookings / Pause table bookings**. Enable refreshes dated slots from opening hours; confirmed holidays and club closures still block affected dates. Existing reservations remain available for permitted management during a pause. The server blocks new requests/walk-ins/wait joins/offer acceptance/rescheduling and suppresses new queue offers; the public website shares status through its existing sixty-second closure poll. See [TABLE_BOOKING_SETUP.md](TABLE_BOOKING_SETUP.md) for precise operation, holiday setup, deployment and owner acceptance.

Local verification passed 171 unit tests, 20 setup/helper tests, types/both builds, nine backend cases and both complete synthetic browser/accessibility workflows. Focused website/app tests verified booking preservation and member cancellation while paused. The browser workflow now uses current booking labels; approved guardian attendance UI is restored with unchanged server filtering, and compact phone quick links avoid measured text overlap. The PostgreSQL suite adds an availability-persistence/cross-client step; CI/provider release outcomes will be recorded after push.

Verified release evidence for **f231143**: all four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/47354626853) passed, including the new PostgreSQL persistence test and both browser workflows. [Cloudflare website build 20a45485-7502-4c5a-a290-05675348401d](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/20a45485-7502-4c5a-a290-05675348401d) succeeded. Public website/app requests returned HTTP 200. Website asset `/assets/index-tF7utVC2.js` returned HTTP 200 and contains `Table booking availability`, both enable/pause labels and the `booking_settings` command. The app still serves `/assets/index-DqsWVq3w.js`, which lacks those controls. This verifies publication of website UI source, not a private settings change or deployed function enforcement. No live setting was toggled by this agent.

**Still owner work:** update `club-api`, `club-jobs`, `club-public` and the separate app Worker, review/apply the previously pending booking-v2 guard migration if outstanding, configure/verify the scheduler, and perform live cross-device/holiday/calendar acceptance. The switch itself introduces no new SQL migration, project, secret or bootstrap requirement. No hosted database/account change or private acceptance was performed by this agent; a website UI build alone does not enforce the new server setting.

## Cork footer release — 4 December 2026

Implementation **e961fe4** is pushed to main. Its [Cloudflare website build](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/c81bba9b-b79e-469c-9a1c-174dc3cf8455) succeeded. Anonymous phone-width browser checks returned HTTP 200 on `/` and `/news`; served asset `index-wjTFoCqB.js` renders the Cork strip at the footer's bottom edge and the "Cork, Ireland" label, with no Cork strip under the header. No backend/account/migration change was made. This does not resolve booking backend and migration tasks 23.15/24.9.

Local Node 22 checks passed: 158 unit tests, 20 setup/helper tests, all type checks and both builds. Thirty local synthetic page/width/colour-scheme checks passed and footer screenshots were reviewed. GitHub check/database/edge jobs passed, but the browser job exposed an existing dark-mode selected-navigation contrast failure also seen on f37e57a. A follow-up changes selected text from fixed white to the existing on-primary token; local home light/dark accessibility checks then passed. The full browser rerun subsequently stopped at its stale exact "Table booking" selector (the UI now says "Table bookings"); it is not reported green. Follow-up tasks 27.5–27.6 track the boundary. Gmail-alias test instructions are in [MEMBERSHIP_WORKFLOW.md](MEMBERSHIP_WORKFLOW.md#testing-with-one-gmail-inbox); no test account or real email was created/sent by this agent.

This is the non-secret status record shared between laptops. Update outcomes here after provider checks; keep credentials and member records in private storage. Source implementation and full remaining product scope live in [OpenSpec status](../openspec/changes/launch-cork-club-platform/implementation-status.md) and [tasks](../openspec/changes/launch-cork-club-platform/tasks.md).

## Membership correction — 16 November 2026

The owner reported a problem while creating a player/membership; the precise screen/error has not yet been supplied. Source review independently reproduced an adult creation blocker (a required guardian selector shown for adults), renewal overwriting an existing period and historical catalogue snapshots changing during correction. Source now separates adult/junior creation and the new/correct/renew editors, preserves period history and snapshots, and strengthens guardian, trial and account-link checks. Details and minimal owner update instructions: [MEMBERSHIP_WORKFLOW.md](MEMBERSHIP_WORKFLOW.md).

No hosted database mutation, migration, private sign-in or manual deployment was performed during this correction. The authorized Git push triggered the existing automatic website deployment; its result is recorded below. Backend and app updates and authenticated cross-device acceptance remain owner actions. There is no new SQL migration for this correction and no need to repeat bootstrap.

Local correction checks passed: 100 domain/adapter tests, 12 setup regressions, type checks, both builds, all three backend checks/HTTP suites and expanded browser workflows for both frontends. OpenSpec and whitespace validation passed. GitHub/production release evidence is recorded separately below when available.

### Verified source and public release evidence

- Source correction **3f6496d** is pushed to `main`. All four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/43892027989) passed: check, edge-functions, venue-qr-database and browser-workflows.
- The independent [Cloudflare website build](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/2ab7ed07-ae69-4639-a9bd-b6bb6aeb69a8) **succeeded**. The earlier automatic-build failure did not recur; its previous cause was not independently established or changed by this correction.
- Anonymous reads returned HTTP 200 on both public sites. Website asset `/assets/index-CrbDP0_x.js` returned HTTP 200, references the pilot project and contains the new renewal editor and junior-only guardian label. This confirms website UI publication, not authenticated backend behavior.
- The app still serves `/assets/index-Cb3vBNfk.js`, which lacks both new UI strings. Its release remains pending. Backend release/version and private acceptance were not tested; update `club-api`, `club-jobs` and `club-public` through `npm run deploy:backend`, then the app through `npm run deploy:platform` on the personal laptop. Website deployment can be repeated through `deploy:club` if needed. Empty payment dates and strengthened server checks require the updated backend; the website UI alone does not fix these rules.
- Offline `setup:doctor` completed with zero failures and four local configuration warnings; it performed no network/provider changes.

Earlier owner progress is recorded in the OpenSpec status: on 10 November the personal-laptop session reported migrations, backend functions and empty owner bootstrap completed; on 11 November the owner reported Auth callbacks, password recovery and sign-in working. These reports supersede the initial pending-confirmation entries below for those steps, without providing current deployment-version or private-workflow acceptance evidence.

## Independently observed — 12 November 2026

| Item | Observation | Limit |
| --- | --- | --- |
| Leeside website | `https://table-tennis-ireland.ttclubsie.workers.dev`, HTTP 200; member sign-in visible; demo role selector absent | No private sign-in/write test |
| National app | `https://ttclubs-app.ttclubsie.workers.dev`, HTTP 200; sign-in visible; demo role selector absent | No private sign-in/write test |
| Frontend activation | Both public bundles have `VITE_ENABLE_LIVE=true` and reference the existing Supabase project | Does not prove Cloudflare Git-build variables are set |
| Public content | Ordinary anonymous website visit receives HTTP 200 from `club-public` | Does not prove private API/jobs/email are accepted |
| Source at start of review | Only GitHub branch `main`, commit `1258a44` from 9 November; no newer owner commits were visible | Laptop settings/deployments can change independently of Git |

No hosted migrations, private sign-in tests, email sends or provider-account changes were performed during this review. The office-laptop network restriction remains in place. The previous statements that the app was undeployed and both clients were synthetic are historical; the observations above supersede those public frontend claims only.

## Source verification for this handover

`npm run verify:local` passed with 80 unit tests, 12 setup/helper regressions, three backend HTTP suites, both builds and both automatic browser workflows. The offline doctor completed without failures; missing private configuration remains local/owner work. New production entry points reject demo or wrong-project settings before publication and rebuild fresh assets. No authenticated hosted acceptance follows from these local results.

## Post-push evidence for source commit 483701c

All four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/43267222371) passed: check, edge-functions, venue-qr-database and browser-workflows. Both public URLs still returned HTTP 200 with sign-in screens and no demo role selector after the push.

Cloudflare's separate automatic website build **failed**: [build 4e0fae3d-b80b-44d8-a719-974df4e6f2ad](https://dash.cloudflare.com/6502a73494f4ee7107b36c620ee76471/workers/services/view/table-tennis-ireland/production/builds/4e0fae3d-b80b-44d8-a719-974df4e6f2ad). Its GitHub check provides no error text; the failure reason is unverified until the owner reads the provider build log. The existing live release remained available. Check the build variables/commands below before retrying; do not remove the production guard to make a failed build green.

| If the build log reports | Owner action |
| --- | --- |
| `production requires VITE_ENABLE_LIVE=true` | Add that exact flag to the Worker's **build** variables |
| Wrong/missing pilot project URL | Set `VITE_SUPABASE_URL` to the existing project URL |
| Missing/unsafe browser key | Set `VITE_SUPABASE_ANON_KEY` to the publishable/anon key; server credentials belong only in server secrets |
| Wrong workspace/build target | Use root `npm run build:club`, `npm run deploy:club`, Node 22 and the existing website Worker/config |
| Another error | Retain its non-secret diagnostic and follow the matching layer; do not reset Supabase or overwrite the live release |

`VITE_ENABLE_PHONE_LOGIN=false` remains the pilot build setting. Configure each Git-connected target separately; laptop environment files do not populate these settings. Rebuild/retry after correcting the actual log-reported issue and verify both public sites afterwards.

## Confirm on the owner account

Use `confirmed YYYY-MM-DD`, `pending`, or `not configured`. Fill public URLs/version IDs where useful; no secret values.

| Check | Owner outcome |
| --- | --- |
| Supabase migration history matches all repository migrations | Owner reported all three applied on 10 November; current audit not repeated |
| Existing owner login and club ownership verified | Owner reported bootstrap on 10 November and successful sign-in/recovery on 11 November |
| `club-api` and `club-jobs` deployed at intended source version | Owner reported deployment on 10 November; 16 November source update and version acceptance pending |
| Exact website/app Auth callbacks configured | Owner reported app Site URL and both redirect origins set on 11 November |
| Both live origins allowed by the API | Pending authenticated acceptance |
| Website request → app approval → website refresh works | Pending acceptance |
| Revoked privileges and unrelated guardian access refused | Pending acceptance |
| Cloudflare Git-build public variables set on each connected target | Website build for 3f6496d succeeded through the live guard; app Git-build configuration remains unverified |
| Private server settings retained in approved storage | Pending confirmation; never copy them into this table |
| Scheduler secret matches function configuration and Vault | Pending confirmation |
| Scheduled jobs execute successfully | Pending confirmation |
| Transactional sending domain/provider configured and test delivered | Pending confirmation |
| Supabase Auth SMTP configured and verification/recovery delivered | Pending confirmation |
| Privacy/safeguarding policy and contacts approved | Pending club configuration |
| Encrypted off-site database/storage backups and restore rehearsal | Pending confirmation |
| Current website source commit / Cloudflare version | 3f6496d automatic build succeeded; new membership UI asset observed above; Worker version ID not queried |
| Current app source commit / Cloudflare version | Source commit/version not supplied; observed asset still predates membership UI correction |

## Remaining product work

Wix archive/media/document parity, additional contact preferences, invitations for unregistered managers, persistent recurrence-definition editing and advanced tournament structure changes remain tracked refinements. Native stores and NFC equipment remain deferred. These do not require inventing another cloud project or forking the app per club.

Use [START_HERE.md](START_HERE.md) for laptop resumption, [PERSONAL_LAPTOP_LAUNCH.md](PERSONAL_LAPTOP_LAUNCH.md) for first-time/remaining account work, and [TESTING.md](TESTING.md) for verification commands and their boundaries.

## Website release check — 30 November 2026

Commit 606c80b: GitHub Quality (check, edge-functions, venue-qr-database, browser-workflows) and Workers Builds passed. The website serves `assets/index-C3kMzdgS.js`, which contains the v2 booking text ("Book a table"), the waiting-list form and the banner pause control, and no longer contains the four-place text or the generic "Release place" button. The bundle is in live mode for the existing project. The earlier Workers Build for 319378f failed without changing the served release. Backend deploys for v2 booking and the timetable (tasks 23.15, 24.9) remain owner actions; the app Worker was not rebuilt.

## Booking redesign releases — 1 December 2026

- af551af (booking floor plan, dialog, My bookings, rules, staff layout toggle, partner-name privacy in `clubView`): GitHub Quality passed; Workers Build passed; served `assets/index-Bvv9zww-.js` contains "Booking rules", "Edit table layout", "Add to calendar", "Keep booking" and "Session full".
- 50dc828 (accessible dialogs replacing browser prompts, staff session desk, reschedule free-place picker, click-to-load map, date-independent browser tests): GitHub Quality passed after removing a network-dependent assertion (dfb5815 failed only that assertion); Workers Build passed; served `assets/index-B28Qgfa0.js`.
- Not live until the owner redeploys `club-api`: the partner-name privacy rule (and every v2 booking rule, tasks 23.15/24.9). The app Worker was not rebuilt.
- 96ba9f0 (Atom feed): the website links to `club-public?…&format=atom`. Until the owner redeploys `club-public`, that link returns the older JSON response instead of Atom. Event detail pages (`/events/<slug>`) are static and live with the website build.
- Pending: review and apply `202612010001_booking_v2_guard.sql` through the personal-laptop review-before-apply migration sequence before the task 23.15 backend deployment; the migration source has only been exercised against the isolated local test database.

## Receipt correction follow-up — 31 December 2026

Post-release financial review found that reversing a mistyped amount still blocked reuse of its real external reference. Duplicate checks now consider active entries: staff can reverse/re-record the corrected amount while retaining all originals; another active use remains refused. Domain and actual-handler regressions cover this; no new migration or provider/account setting is required beyond the pending shop release. After a failing regression, 240 domain cases and eleven backend cases passed locally, including actual HTTP reversal/replacement. Correction source 708274f passed all four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/53033105643) and its separate Cloudflare website build. Final total is 269 unit cases, twenty setup/helper and eleven backend cases; both clients/public browser and actual SQL pass. Backend/app/private acceptance remains owner work.
