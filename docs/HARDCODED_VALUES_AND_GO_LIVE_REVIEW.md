# Hard-coded values and launch review

Release update: this audit describes main `311a7ec`. The later OpenSpec 34–35 source corrects blank-policy reads, current timetable/calendar/subscriptions, fixed catalogue prices, year/eligible test fixtures and the approved waiting-offer duration. See [DEPLOYMENT_STATUS](DEPLOYMENT_STATUS.md) for exact-source CI/publication and the still-open backend/app/private launch gates. Other content/profile/multi-club findings remain in the task ledger.

Reviewed 31 December 2026 against main `311a7ec`. This is a source audit and proposed implementation order, not a completed cleanup. No application behavior, hosted account, database, DNS or private member record was changed. OpenSpec section 33 tracks the work.

## Main finding

Remove duplicated operational facts and silent fallbacks first. Moving every string into an environment variable would make club administration harder and would not solve inconsistent data. Some values are already editable, some belong to deployment configuration, and some are approved rules that should stay enforced in shared code.

## Before real-member use

### HC-01: Blank policy settings silently become configured — high priority

`packages/domain/src/operations.ts:402–416` fills empty privacy, safeguarding and policy fields from fixed Leeside constants inside `upgradeClubState`. This mutates the input during a read. `join` later checks only that privacy/policy strings exist (`1724–1737`). A local fresh-club probe started with blank values, read the state, then successfully applied with explicit consent despite no management policy configuration.

This conflicts with the existing club-administration requirement that missing policy values remain unconfigured. Imported text may be useful as an editor draft; it must not silently satisfy the publication check. Preserve existing saved values, require an explicit authorized save/publication, and test that reads do not populate or resurrect cleared settings. Existing records previously populated by this code need management review; do not bulk-delete them or infer approval from nonempty text. This is a source finding, not evidence about the currently deployed private backend.

### HC-02: Homepage opening hours disagree with the operational timetable — high priority

`apps/club-web/src/sessions.ts` contains a separate fixed five-session timetable. `App.tsx:63–74,381–409` uses it for the next-session card and regular hours; `structured-data.ts:54–77` receives the same fixed hours. Booking uses the editable timetable in `packages/domain/src/timetable.ts` and `operations.ts`. The calendar page already loads live weekly definitions, but the homepage does not.

At the fixed test time 1 January 2027, 18:30 Dublin time, the homepage helper reports a session in progress while the booking policy reports New Year's Day closure. The page has a holiday caveat; that does not make the conflicting status correct. Use a single validated public projection for dated next sessions, weekly hours, closures/holiday decisions and structured data. A failure to load current status must be distinguishable from an open session. Keep the approved timetable as an explicit seed/reference, preserving manager edits.

### HC-03: Calendar subscription points to a static export — high priority

`apps/club-web/src/content/calendar.ts:24` sets the subscription to `/leeside-calendar.ics`; `CalendarPage.tsx:125–146` publishes it. `scripts/build-calendar.mjs:6–15` builds that file from `demo.ts` weekly hours and imported JSON. It cannot see runtime timetable edits, holidays or closures. Its weekly recurrence has no end date, so old hours can recur indefinitely. Meanwhile `club-public?club=…&format=ics` already has a live generator.

Connect the advertised subscription to the authoritative feed, or implement a stable website endpoint that serves that feed without importing private data. Preserve/reconcile event UIDs and cancellations so existing subscribers do not retain duplicates or cancelled sessions. Label a downloaded snapshot separately from a subscription. Test a saved retime/closure in booking, the public page and a fetched subscription.

### HC-04: Waiting-list default conflicts with the agreed offer duration — high priority

`session-booking.ts:47` defines 60 minutes and OpenSpec table-practice-booking requires 60 minutes, capped at session start. However `emptyClub` sets `settings.holdMinutes = 30` (`operations.ts:384`), and `bookingPolicy` passes those settings into the rules (`1427–1428`). A fresh-club cancellation/waiting-list probe produced a 30-minute offer.

Separate the old approval-hold terminology from waiting-list offers and establish one authoritative approved duration. Do not silently rewrite saved manager settings or the expiry of offers already issued. Cover bootstrap, the API, scheduler, UI wording and boundary-at-session-start behavior in tests. The synthetic example is not evidence that the actual hosted club uses 30 minutes.

### HC-05: Current CI depends on the date — high priority

[Current main Quality run 53020831480](https://github.com/tamil07/table-tennis-ireland/actions/runs/53020831480) failed edge-functions and venue-qr-database; check and both-client browser-workflows passed. Earlier ae15498 green results remain historical, not proof this later run passed.

`runtime.integration.test.ts:8,237` and `database.integration.test.ts:25–30` build fixtures from `demoClub()` and choose the first future session using the running clock. At the observed failure time, 31 December 2026 after training started, the next fixture was 1 January 2027. A local reproduction using that fixed time returned “The club is closed on this public holiday.” This explains the HTTP resume assertion and is consistent with the first database booking failures; later database assertions cascade and still require rerun after fixture correction.

Use explicitly eligible fixture sessions and controlled test clocks, with separate holiday, midnight and daylight-saving cases. Do not disable holiday enforcement, loosen CAS checks, or expose a caller-controlled production clock to make tests pass. Rerun all four quality jobs after fixing the fixtures.

## Other operational facts to centralize

| Item | Current source and effect | Recommended destination |
| --- | --- | --- |
| Main News page and new posts | `Newsroom.tsx:1–17` and `Pages.tsx:52–54` read imported `NEWS`; runtime posts render separately in `ClubPublished.tsx:80–93`. Publishing does not automatically add a post to the main News listing/detail routes. | One public publication model joining retained source-backed archive entries and current published records, with provenance, stable IDs, dates and withdrawal behavior. Never include drafts/private records. |
| New events and the main calendar | `CalendarPage.tsx:61,107` adds imported `CALENDAR_EVENTS` to generated training; `loadLiveTimetable` drops other response fields. Runtime events have a separate published listing. | Consume published runtime events in calendar/upcoming/archive/detail views; retain imported history and deduplicate. Link external tournament results using the existing provenance rules. |
| Public email, phone, address, maps and social links | `App.tsx:22–25`, `content/wix-content.ts:58–68`, `MapLinks.tsx:5–19`, `structured-data.ts:61–75` duplicate club facts. | A typed public club profile editable by the permitted content team, with validated URLs and audit. All visible contacts, enquiry links, maps and structured data consume it. Do not switch to `info@…` before management approves its use. |
| About, coaches and policies | `Pages.tsx:115–127` renders imported text; coaching names also occur directly in `App.tsx:365–367` and `wix-content.ts:49–54`. Runtime policy updates do not replace `/policies`. | Published editable content with source-backed initial drafts, explicit publication and versions. Keep coaching biographies separate from private player notes and performance data. |
| Membership price presentation | `App.tsx:84–106` fetches prices once, ignores an empty catalogue, maps zero to “Ask the club” and rounds cents to whole euros. The contact section uses this list; the published membership section formats current prices separately. | One validated catalogue projection and EUR formatter. Distinguish loading, unavailable, zero price and deliberately empty catalogue; do not revive retired products through a legacy fallback. Existing period snapshots and manual-payment rules stay unchanged. |
| Club selection | Shared components use `pilotClubId` from `operations-demo.ts:3`; status/feed hooks in `ClubPublished.tsx` always use it, while some website fetches resolve `VITE_DEFAULT_CLUB_SLUG`. | Separate validated production club context from demo fixtures; make status requests follow the selected club when implementing multi-club operation. Keep Leeside as the approved pilot default; a public club ID is not a secret or permission grant. |
| Domain/canonical/share URLs | `structured-data.ts:63`, `index.html:25`, `club-public/index.ts:53–55` and setup templates contain workers.dev destinations. | One validated deployment/public-origin configuration after domain approval. Keep the shared national app origin distinct from the club website; update Auth return URLs, server origins and metadata together. Domain choice remains OpenSpec 32, not an audit decision. |
| Calendar years | `ClubPortal.tsx:25,340` offers 2026–2035 and starts at 2026; `holidays.ts` is a finite reference dataset. | Default to the current Dublin year and derive supported choices from validated available data. Show a clear unsupported-year state and review dataset coverage/substitute-day policy; do not guess missing dates. |
| Session/template capacity | `timetable.ts:54,132–133` seeds capacity 12/tables 6; manual session creation still validates a four-player capacity ceiling (`operations.ts:2459–2460`). Reservable-place rules allow two. | Clarify and separate overall/coached-session capacity from reservable two-place capacity. Share valid defaults and maintainers' inventory; do not globally replace every 4 with 2 or infer a stored capacity migration. |
| Repeated network requests | Private views poll every 15 seconds; public consumers poll every minute and some use separate fetch code. Calendar live data is loaded only on mount. | Reuse a validated public-data client; pause unnecessary hidden/offline polling, refresh on focus/reconnect, expose stale/unavailable status and measure actual function calls/egress. Keep server authorization/current closure checks for writes. |

## Values that should remain deliberate code or deployment rules

- Keep server-enforced two-place capacity, one active place per player, approved 14-day booking window, five-day match review, incomplete-result exclusion, guardian/role checks and bounded input/abuse limits. Use shared named constants where duplicated; changing a business rule requires an explicit decision and tests.
- Keep the QR expiry ceiling enforced server-side. UI countdowns may share the constant; a club administrator must not be able to disable security checks through a generic configuration form.
- Keep Europe/Dublin and EUR as explicit Ireland-pilot rules. Use shared formatting helpers rather than adding arbitrary timezone/currency options before there is a requirement.
- Keep the live-build safety checks in `scripts/check-client-env.mjs`, including the approved Supabase project and browser-secret rejection. Centralization must not weaken deployment validation. Private credentials belong in provider secrets/local ignored files.
- Keep dependency pins, migration identifiers and Wrangler's compatibility date as deliberate version controls. They are not current-date fields and should not be automatically replaced with today's date.
- Keep synthetic names, example metrics and fake records in explicit previews/tests. `apps/platform/src/App.tsx:12` returns the operational portal in live mode; its later Alex Sullivan/demo-club dashboard is not evidence that production displays those records. Separate preview entry points/bundles later if measurements justify it.
- Membership types/dates/payments, grants, trials, the optional 10/3-day reminder choices, digest settings, timetable edits, table allocation and feature/booking switches already have runtime commands/forms. Reuse those rather than building duplicate configuration systems.
- Imported historical articles/events and approved logo assets can remain versioned content. Their age alone is not a bug; the problem is using historical snapshots as current operational truth or requiring code edits for new club updates.

## Proposed implementation order

1. Correct blank-policy/read behavior, waiting-offer defaults/terminology and date-dependent tests. Preserve existing data/issued offers and add historical-state, permission and boundary regressions.
2. Connect homepage hours/next-session/structured data and subscription feeds to the same current timetable/closure data. Address current-year selection and visible unavailable/stale states.
3. Join main news/calendar/detail pages to published runtime records; retain source-backed archives, approval, revisions and privacy boundaries.
4. Add the public-profile/content editor for contacts, About/coaches and current policy publication; consolidate catalogue/price presentation. Seed approved drafts without silently overwriting current records.
5. Apply the agreed domain configuration, then release the verified backend, website and separate app and execute the owner acceptance checklist. Domain preparation can proceed independently; real-member launch waits for the relevant source/provider/acceptance gates.

Do not introduce a new repository, generic website plugin service, new payment gateway or a large framework/portal rewrite as part of this cleanup. The one-year Leeside pilot boundary is unchanged. The large portal/domain files merit a later incremental refactor, with the current integration suites retained.

## Launch improvements beyond hard-coded values

- Record exact deployed backend/app versions and verify cross-device sign-in, membership renewal, role revocation, booking competition/waiting offers and guardian attendance on real phones. A successful website build does not verify those operations.
- Verify sender identity, Auth mail, expiry/booking/invitation delivery, scheduler timing, retry/idempotency and suppression. Claim-link creation still does not queue claim outreach mail.
- Confirm policy publication, safeguarding responsibility, guardian access and retention approval with management; test private/public projections and revocation. This is implementation/acceptance work, not a claim of legal compliance.
- Exercise private database/file backup and off-site restore, monitoring/support ownership and usage thresholds before importing real members. Measure JSON aggregate size, audit growth, egress and simultaneous writes before expanding beyond the pilot.
- Keep public source fallbacks clearly identified, avoid showing “open/current” when the current feed is unknown, and provide actionable errors. Add large-list/loading/empty-state and keyboard/phone checks.

## Evidence and limits

Four in-memory probes used only synthetic profiles and source functions: blank-policy read/join; fresh-club 30-minute waiting offer; homepage in-progress versus New Year's Day closure; date-dependent first-future-session booking rejection. No hosted database call or private sign-in was made. Offline `setup:doctor` reported zero failures and four local configuration warnings.

Anonymous reads during this review returned HTTP 200 without page JavaScript errors for website asset `index-BJIGZEza.js` and app asset `index-DqsWVq3w.js`. The app remains the older observed UI; private backend acceptance is unverified. Current main CI is red as described in HC-05. Full unchanged application suites were not rerun for this documentation-only audit, and no audit item is marked implemented merely because it has been identified.
