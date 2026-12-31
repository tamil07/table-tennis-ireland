# Public timetable, subscriptions, membership prices and policies

Decision and source update: 31 December 2026. Existing public contacts stay unchanged. Current public prices come from the management catalogue and public policies come from saved management settings. Imported news/events and media-upload work are retained/deferred; this update does not add a new storage service.

## Change opening hours or close the club

1. Sign in with an authorised maintainer/coach account and open **Timetable**.
2. Use **Add or change a weekly session** for a permanent timetable change, or **Change one date** to move/cancel an individual session.
3. For weather, maintenance, natural calamities or a tournament occupying the hall, add a dated hall closure with a clear public reason. Use the existing closure editor and reopen action when appropriate. Creating a tournament record alone does not close the hall automatically.
4. Review affected bookings. Closing a session/calendar event does not delete or silently cancel the players' existing reservation records; the established staff-review process remains.
5. Check the homepage next-session card, regular hours, closure notice and calendar. Public data refreshes every minute and on focus/reconnection. The next-session card skips closed dates; regular weekly hours remain labelled as a pattern with date exceptions on the calendar.

All current views use the same published timetable, holiday decisions and closure data as the command service. Missing/malformed/unavailable current data is labelled unavailable rather than replaced with old open hours. The approved timetable remains a seed/reference for explicit previews, not live truth. Structured opening-hours data uses dated current occurrences; the build no longer embeds fixed opening hours.

## Calendar subscriptions

- Open **Calendar → Add to your calendar** and use the subscription address shown there. It points directly to the existing public `club-public?club=…&format=ics` feed; it requires no new provider account or calendar database.
- The live feed generates dated sessions for the current horizon. Retiming, closure and reopening preserve each session UID; future cancellations remain present with cancelled status. No player or booking details enter this feed.
- Calendar apps control when they refresh. Check the website/app for urgent closures; a feed is not an immediate emergency notification service. A downloaded `.ics` file is a snapshot, not an automatically updating subscription.
- The old `/leeside-calendar.ics` file remains a legacy snapshot for existing links. Existing subscribers must remove that old subscription and use the newly advertised live address to avoid stale recurring hours or duplicate events. The site no longer advertises the old address for new subscriptions.

## Membership types and prices

Use **People & memberships → Membership types** to add, edit or retire products. Public views read that catalogue, preserve cents, show zero prices as zero, and distinguish an empty catalogue from a loading/error state. There is no automatic return to €190/€100/€10/€5 when all types are retired or unavailable. The About page links to current membership information rather than displaying old fees. Source archive text is retained for provenance.

Membership periods, price snapshots and manual-payment history are unaffected. This does not add online payments or implement per-visit entitlement accounting. Existing public email, phone/address, maps, social links and coaching biographies are retained; no public contact editor was requested for this batch.

## Publish policies

Use **Management → Public safeguarding and privacy information**, with privacy permission, to review contacts and policy text and save the approved values. Suggested imported text is a draft until explicitly saved. `/policies` uses the saved public values. Empty settings stay unconfigured on read; they do not silently acquire imported contacts/text to satisfy registration requirements.

Already saved values are preserved. Management must review any values populated by earlier releases; this change cannot infer whether older text was personally approved. Do not clear existing records or re-bootstrap the club. Public-content consent does not itself configure application privacy settings.

## Calendar year and reference coverage

The holiday selector starts in the current Europe/Dublin year and derives choices from the available reference dataset. If the current year is outside that dataset, it is shown as unsupported and import is disabled; dates are not invented. Existing holiday decisions and opening exceptions are preserved.

## Release and verification

No new SQL migration, project, secret or owner bootstrap is required. Deploy the updated backend and separate app from the permitted personal connection, preserving existing settings/secrets. The website follows its normal Git build. This batch includes the blank-policy correction, so update all three functions together using `npm run deploy:backend`, then the app using `npm run deploy:platform` after reviewing the launch guide. Source tests are not hosted acceptance.

Local verification: 238 unit cases (210 domain / 7 website / 21 adapter), 20 setup/helper cases, ten backend cases, standalone SQL-suite type check, both complete synthetic browser workflows and a separate public browser workflow with all external requests intercepted at a `.invalid` origin. The public check covers retiming/closure refresh, exact/empty prices, outages, subscriptions and policy withdrawal. Exact-source CI/publication outcomes belong in DEPLOYMENT_STATUS.md and OpenSpec 34.

Owner acceptance: save a real timetable edit and temporary closure, check website/app/booking/feed agreement, test reopening and affected-booking review, verify prices after edit/retirement, publish/review policies and check a real calendar subscriber. Provider refresh behavior, private writes and actual notification delivery remain owner checks. All four 1ccfc63 Quality jobs (including real SQL) and its separate Cloudflare website build passed. Owner backend/app and real-subscriber acceptance remain open. The subsequent waiting-offer correction is supplied with the shop follow-up in OpenSpec 35; existing issued deadlines are preserved. Other content/profile/domain/launch gates remain in OpenSpec 33.
