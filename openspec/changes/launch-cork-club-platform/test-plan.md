# Manual test plan: live member app and public website

Use the owner account for management checks, and separate test accounts for player, guardian, coach and manager checks. Name every test record starting with `TEST` (for example "TEST Player One", "TEST Adult Monthly"), so it can be found and removed later. Never use real people's details. Record the result of each step (pass, fail, or note) with the date.

Live app: https://ttclubs-app.ttclubsie.workers.dev/
Public website: https://table-tennis-ireland.ttclubsie.workers.dev/

## 0. Before testing
- Hard-refresh both sites (Cmd+Shift+R) so the latest build loads.
- Confirm the sign-in page appears and the demo role picker does not.
- Confirm the backend has been redeployed after the phone and date-of-birth changes (see task 14.x and section 19 of tasks.md).

## 1. Sign-in and account (live app)
1. Sign in with the owner account. Expected: the workspace opens with the owner's name.
2. Sign out, then choose "Forgot password" and enter the owner email. Expected: a reset email arrives; the link opens the app.
3. Sign in with a wrong password. Expected: a clear error, no access.
4. Sign in with a second test account that has no role. Expected: no management tabs, only what that person may see.

## 2. Overview
1. Open Overview. Expected: counts and setup hints load without errors.
2. Add one TEST person. Return to Overview. Expected: the people count changes.

## 3. Table booking
1. Publish a TEST session first (see Sessions & hall). Open Table booking and choose it.
2. As a second test player, request a place. Expected: the request shows as pending.
3. As the owner, approve it. Expected: the place shows as confirmed; the table counts update.
4. Try a second request by the same player for the same session. Expected: refused (one place per player per session).
5. Fill all four places on one table, then try a fifth. Expected: refused.
6. Decline or cancel a request. Expected: the place is released.

## 4. People & memberships
1. Add a TEST adult with first name, second name and nickname. Expected: the full name appears in lists; the nickname shows in the editor.
2. Enter a mobile number: choose Ireland (+353) and type `087 123 4567`. Expected: saved; the editor shows the number in the same format.
3. Enter an invalid mobile number (for example `12`). Expected: refused with a clear message.
4. Enter a date of birth in the future. Expected: refused.
5. Add a TEST junior (through a guardian account) without a date of birth. Expected: refused, asking for a date of birth.
6. Add the same junior with a date of birth. Expected: saved.
7. Create a TEST membership type with a price and duration. Expected: it appears in the catalogue.
8. Assign that type to the TEST adult with start and end dates, status active. Expected: the membership shows as active.
9. Set the status to cancelled. Expected: the membership no longer counts as active; history is kept.
10. Retire the TEST membership type. Expected: it can't be assigned to new members; existing records remain.
11. Edit the TEST adult's name and save. Expected: the new name appears everywhere (lists, booking, attendance).
12. On a phone width, check the people list and editor stack without sideways scrolling.

## 5. Attendance
1. During an open TEST session, check in the TEST adult with the app. Expected: attendance recorded.
2. Mark a second TEST player "Not attending". Expected: recorded separately from booking.
3. Check in a person whose membership has expired (or was cancelled). Expected: check-in is recorded, with a follow-up alert for admins.
4. Make a correction to an attendance entry. Expected: the correction is recorded, and the original is kept in history.
5. Confirm that a booking alone does not count as attendance.

## 6. Sessions & hall
1. Publish a session for a future date and time in Ireland time. Expected: it appears on Sessions & hall and on the public timetable once published.
2. Set the tables and their capacities. Expected: saved; shown in Table booking.
3. Cancel the TEST session. Expected: marked cancelled; players with places are told (check Messages).
4. Check a holiday exception. Expected: the day is closed.

## 7. Matches
1. Create a TEST singles event. Expected: it appears in the events list.
2. Enter a match between two TEST players and score it. Expected: the result saves.
3. Ask the opponent to approve the result from their account. Expected: the result shows as approved after approval; without approval within five days it is auto-approved.
4. Write a private reflection as one player. Expected: the opponent cannot see it.
5. Check that coach summaries show counts only, not private notes.

## 8. Tournaments
1. Create a TEST tournament with a format and points. Expected: it appears in the list.
2. Add players or a delegation. Expected: they appear in the draw.
3. Enter a result. Expected: standings update; a dispute goes to the coach.

## 9. Coaching
1. Add a TEST coaching tag (for example "forehand"). Expected: it appears in the tag list.
2. Record a development note for a TEST player. Expected: the note is private to the coach and the player/guardian sign-off is needed before a summary shows as complete.
3. Check the coaching aggregate report. Expected: counts only, no diagnoses.

## 10. Messages
1. Send a test notice to the TEST adult. Expected: queued, not marked sent, until the email provider is configured.
2. Unsubscribe the TEST adult from optional emails. Expected: the preference saves.
3. Check the work queue for delivery issues. Expected: any failed or queued messages are listed.

## 11. Management
1. Enter the privacy contact, safeguarding contact and policy text. Expected: saved; the public website shows the policy text.
2. Keep automatic retention off. Expected: setting saved as off.
3. Grant a second TEST account the membership permission only. Expected: that account can open People & memberships but not Management.
4. Revoke that permission. Expected: the account loses access on its next page load.
5. Check the club's public join code and website address. Expected: correct values.

## 12. Public website
1. Open the home page on a phone (390 pixels) and a desktop. Expected: no sideways scrolling; header, menu and skip link work.
2. Check the next-session card, the timetable, the membership plan, news, FAQ and policy links, with and without published content.
3. Switch the device to dark appearance. Expected: text stays readable.
4. Turn on reduced motion. Expected: the ticker and animations stop or slow.
5. Sign in on the website with a test account and try the join, child and subscription forms. Expected: each saves or refuses with a clear message; a child needs a date of birth.

## 13. Cross-cutting checks
- Accessibility: use Tab through each page; focus is always visible.
- Errors: a failed save shows a message and keeps what was typed.
- Refresh: after a change on one screen, reload and confirm it persists.
- Two devices: sign in on a phone and a laptop; a change on one appears on the other after refresh.

## Table booking: detailed test cases (21 November 2026)

Prerequisites: one published session in the future (Sessions & hall), with at least one reservable table; a TEST player account and a second TEST player account; the owner account for management steps.

### As a member (TEST player account)
| # | Steps | Expected |
|---|---|---|
| MB1 | Open Table booking. | Sessions you may book are listed; no approve, decline, cancel-for-others or move controls. |
| MB2 | In "Request a player place", choose your player, choose a table and place, press Save. | A pending request shows against that session and place. |
| MB3 | Try to request a second place in the same session. | Refused: one active place per player per session. |
| MB4 | Cancel your own pending request with "Cancel place". | It is removed and the place is free. |
| MB5 | Request again, then wait for the owner's decision. Refresh the page. | The status is still pending, and it updates after approval. |
| MB6 | After approval, check the booking shows as confirmed. | Confirmed status and table and place are shown. |
| MB7 | Try to cancel within the cutoff period (default 2 hours before the session). | Refused with a message about the cancellation cutoff; no change. |
| MB8 | Check a booking for another player's name is not visible or editable to you. | Not visible or editable. |

### As management (owner account)
| # | Steps | Expected |
|---|---|---|
| MG1 | Open Table booking. | The TEST member's pending request is listed with Approve place and Decline. |
| MG2 | Press Approve place. | Status changes to confirmed; the table count updates. |
| MG3 | Press Decline on a second request. | That request is declined and the place is free. |
| MG4 | Fill one table to four places with four TEST players (approve each). Request a fifth. | The fifth is refused: session or table capacity reached. |
| MG5 | Press "Move to…" on a confirmed place and choose another table. | The place moves; the old place is free. |
| MG6 | Press Release place on a confirmed place (no-show). | The place is released and free for another request. |
| MG7 | Press Cancel place on a confirmed place. | Cancelled; the member sees it cancelled. |
| MG8 | Check the hold: leave a pending request past the booking hold (default 30 minutes). | The request is released automatically, or marked as expired, as the owner's setting says. |
| MG9 | Check the member's view again after each change. | Matches management's view after a refresh. |
| MG10 | Cancel the whole session from Sessions & hall with bookings in place. | Players with places see the cancellation (Messages). |

Record each result as pass or fail with the exact message. Start with MB2 and MG1, since the others depend on them.

## Table booking v2 (board rules, 22 November 2026)

Purpose: members book open tables 7–12 for practice and drills outside regular training and coaching. Tables 1–6 are coached and are not booked by members.

Prerequisites: a published session in the next fourteen days; two TEST member accounts, one TEST parent with a linked child, and the owner account. Times are Europe/Dublin.

| # | Steps | Expected |
|---|---|---|
| V1 | As a member, open a session more than fourteen days away. | Booking is refused with the date it opens. |
| V2 | Within fourteen days, book Table 8 place 1 and enter a partner's name. | Booking confirmed at once; the partner's name shows on the second place. |
| V3 | Try a second place for the same player in that session. | Refused: one place per player per session. |
| V4 | As the other TEST member, book Table 8 place 2. | Refused: place taken (the partner holds it). |
| V5 | As a waiting TEST member, join the waiting list when all reservable places are full. | Shown as on the waiting list. |
| V6 | The booker cancels more than two hours before the session. | Booking cancelled; the waiting member receives an offer by email and in the app. |
| V7 | The waiting member accepts the offer. | Place confirmed for them. |
| V8 | Repeat V6; the waiting member declines. | The next waiting member (if any) is offered it; otherwise the place is free for walk-ins. |
| V9 | Repeat V6; leave the offer for sixty minutes. | Offer expires; the place passes on or stays free. |
| V10 | The booker tries to cancel less than two hours before the session. | Refused with the two-hour message. |
| V11 | Booked player checks in within the window. | Booking shows checked in. |
| V12 | Ten minutes after the start, staff release an unchecked place. | Place released; the booked player is notified. Staff cannot release before ten minutes. |
| V13 | After the start, a walk-in takes a free reservable place. | Confirmed as a walk-in. Advance booking after the start is refused. |
| V14 | Create a public holiday or a maintenance closure that covers a session. | Booking that session is refused with the closure reason. |
| V15 | Lift the closure. | Booking reopens. |
| V16 | Try to book on 28 December 2026 (substitute holiday). | Refused as a public holiday. |

Record each result as pass or fail, with the exact message shown.

## Timetable management v3 (22 November 2026)

Prerequisites: the backend and website deployed; a TEST coach account, a TEST member account and the owner account; one published session in the next two weeks with at least one booking.

| # | Steps | Expected |
|---|---|---|
| T1 | As the coach, open Timetable and change a weekly session's time from a date next week. | The new time shows in the Timetable list, the Table booking screen and the public calendar. |
| T2 | As the coach, move one Thursday to another time with a reason. | Only that date changes; the history shows the change with the reason. |
| T3 | As the coach, cancel one Sunday with a reason. | Bookings on it are listed for review and the players are notified; the calendar shows it cancelled. |
| T4 | As the coach, add an extra Saturday session. | It appears in booking and the calendar. |
| T5 | As the owner, add a closure across 23 December to 5 January. | No session in that range is bookable; the calendar shows the range closed; bookings in it are listed for review, not cancelled. |
| T6 | As the member, try to change the timetable. | Refused; nothing changes. |
| T7 | Open the change history. | Each change shows the date, the person, the reason and what changed, in plain language. |
| T8 | Reopen the closure. | Sessions in the range can be booked again. |

Record each result as pass or fail, with the exact message shown.

## Club-wide booking availability (4 December 2026)

Prerequisites: updated backend/clients and the prior booking-v2 database guard, one owner/access-manager account, a TEST member/guardian, configured opening hours and a test date within fourteen days. Keep owner and member in separate browser profiles. Synthetic/local results do not establish hosted acceptance.

| # | Steps | Expected |
|---|---|---|
| A1 | In Management, select Enable table bookings, including when status is already Enabled. | Dated opening sessions appear/refresh without duplicate generated sessions; weekly hours are unchanged. |
| A2 | Member books a free open-table place. Owner pauses bookings; refresh the member view. | Existing booking remains; the pause notice appears and new booking/waiting controls are unavailable. |
| A3 | Try a stale/direct new booking, walk-in, waiting join, offer acceptance or cross-session reschedule while paused. | Server refuses, including staff attempts; no reservation changes. |
| A4 | Cancel an existing booking within policy or check in within its window during pause. | Permitted action succeeds; attendance remains a separate workflow. |
| A5 | Free a place while another member is waiting; allow an existing offer to expire during pause. | No new offer is generated; original deadlines are retained and expired offers do not revive on enable. |
| A6 | Enable again and refresh member/public views. | Eligible slots reopen under normal advance windows; the public pause notice disappears within sixty seconds. No existing records are cancelled. |
| A7 | Close a holiday or add a hall closure, then pause and enable. | The date stays unavailable; booking and public/subscribed calendars reflect the closure; affected existing bookings remain for staff review. |
| A8 | Attempt toggle as a member or after access permission is revoked. | Control is unavailable after refresh and direct server updates are refused. |
| A9 | Repeat using website and app against the same hosted club. | Both read the same stored switch and reservation state; no synthetic fallback. |

No blocking product questions remain. Save non-secret live outcomes in docs/DEPLOYMENT_STATUS.md. See docs/TABLE_BOOKING_SETUP.md for exact owner instructions.

## Historical state compatibility (4 December 2026)

Developer checks use synthetic historical shapes in isolated unit/HTTP/PostgreSQL fixtures. Never delete fields from a hosted club to recreate these cases, upload test fixtures to production or request a private member export merely for reproduction.

| # | Fixture/action | Expected |
| --- | --- | --- |
| C1 | Read valid schema-1 state without the later `publicHolidays` collection through private/public/jobs/client paths. | The known field defaults to an empty list in memory; no database write or revision bump. |
| C2 | Enable bookings on that historical state through the authorized API. | Normal CAS commit succeeds without undefined `.find`; records, closure decisions, hours and unknown fields are preserved. |
| C3 | Return a historical snapshot from an older backend or load a stored synthetic snapshot. | Client normalizes it without resetting storage or silently switching a live client to demo records. |
| C4 | Supply malformed explicit holiday data, missing critical collections or a partial configured timetable in isolated fixtures. | Meaningful failure; no blank-data reconstruction, erased closure decisions or overwritten opening hours. |
| C5 | Owner updates actual functions/clients, reloads and retries the original failing action once. | Record the action, deployment revision and success/error. This owner-only result is pending and is distinct from synthetic reproduction. |


## Management and onboarding acceptance (4 December 2026)

Local sources: management-workflows.test.ts; runtime/public/jobs HTTP integration suites; management-browser-check.mjs in both frontend browser workflows. Provider/account acceptance below is owner-run after deploying functions and both clients. Use synthetic test accounts, not real junior records; do not attach private exports to GitHub.

| Case | Expected result |
| --- | --- |
| M1 New verified account opens a booking deep link | A single action opens Overview application; other areas contain no duplicate form |
| M2 Adult submits once; parent adds junior from Overview | Submitted status and manual-assignment guidance; no duplicate application or paid membership; child needs current guardian/policies |
| M3 Management creates/corrects/renews from focused membership areas | Period/type/person lists have independent editors; renewal preserves old dates/snapshot and switching areas preserves unsaved drafts |
| M4 Applications disabled after visitor loaded a page | Stale API join/child/trial refused, no player/work duplicate; staff manual administration remains possible |
| M5 News/calendar/archive/member sessions/Google controls toggled | Both clients update appropriate visibility, supported public feeds refuse disabled content, stored records/bookings remain; email sign-in still works |
| M6 App readiness absent/false, then true after updated release | Embedded website workspace remains until confirmed; all member/Join/booking links then use configured safe HTTPS app origin and club/view; rollback restores embed |
| M7 Access manager invites an unregistered adult | Pending seven-day invitation and bounded queue, no immediate account/grant/membership; authorized email contains no private member data |
| M8 Wrong email / unverified email / forwarded link / expired or revoked invite | Acceptance refused; issuer access removed also refuses; revoked/expired queued outreach suppressed |
| M9 Matching verified adult accepts, then management revokes role | Exactly invited permissions, one profile/no paid membership; repeated same request id harmless; subsequent revoked commands fail |
| M10 Private alternate contacts and primary manual preference | Up to five valid contacts, no Auth/email redirect; family/membership-only projection; removing guardian link removes subsequent access |
| M11 Two browsers website/app | Application, membership, flags and accepted/revoked grants share the authoritative club revision; no synthetic fallback |

Record date, source/backend/frontend versions and actual mail result in docs/DEPLOYMENT_STATUS.md. Frontend Git publication alone does not pass M4/M7–M11.
