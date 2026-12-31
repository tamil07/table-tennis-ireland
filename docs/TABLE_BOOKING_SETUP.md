# Opening hours and the table booking switch

31 December source correction: newly issued waiting-list offers use the approved **60 minutes**, capped at session start. Historical saved `holdMinutes` and existing issued deadlines are preserved; the obsolete management hold editor is removed. Updating all three backend functions is still required for this rule to apply on hosted requests/jobs. See OpenSpec 33.3/35 and DEPLOYMENT_STATUS for verification/owner gates.

**Your next action: complete [the admin-and-member booking test checklist](#next-action-admin-and-member-booking-test) below.** Status: not yet completed by the owner. Start with its deployment prerequisites, then execute the first-test sequence using two browser profiles. This is OpenSpec task **28.10**: finish the deployment portion of **28.9** first, then use this checklist to record its live acceptance results.

Decision recorded 4 December 2026 in OpenSpec `specs/table-practice-booking`, `design.md` and tasks section 28. Source/tests are separate from hosted deployment. No new SQL migration is required by this switch; the previously pending booking-v2 guard migration still needs its own review/application before live booking acceptance.

## The rule

The saved weekly timetable defines opening sessions. Dated sessions for the next sixty days come from those hours and any one-date changes. Their open-table places can be booked during the normal fourteen-day advance window. The club-wide switch can pause new bookings across all dates. A confirmed holiday closure or another hall closure blocks its dates even when the switch is enabled.

Opening the booking feature does not mean reopening the physical hall. Pausing it does not cancel sessions, existing reservations, attendance or matches. Timetable/calendar consumers continue to show opening hours and recorded closures. The public website refreshes its pause/closure status within sixty seconds; the server checks the current state on each command.

## Management steps

1. Sign in with the existing owner account or an individual management account with **access** permission. Ordinary membership, booking or coaching permission alone does not grant this club-wide control.
2. Open **Management → Table booking availability**.
3. Use **Enable table bookings** to enable bookings and refresh dated sessions from the saved timetable. Older clubs without a saved timetable use the already approved five-session Leeside default. This button also works when the status already says Enabled, so an empty session list can be populated without first pausing.
4. Open **Timetable** to review or change weekly hours and one-date exceptions. Saving changes reconciles dated sessions immediately; the configured scheduled job keeps the sixty-day horizon moving. Real opening-hour changes belong here, rather than repeatedly publishing duplicate manual sessions.
5. In **Sessions & hall**, import the Irish holiday list and choose **Close** or **Open** for each holiday. Importing the list is not a recorded club decision. Add extra closures through **Block the whole hall** with dates/times and a reason. Confirmed closures flow to booking and the public/subscribed calendars; existing bookings require staff review rather than silent cancellation.
6. In **Table bookings**, inspect the session's allocations: the agreed practice model has coached tables 1–6 and reservable tables 7–12 with two places each. Review the real layout before accepting members.
7. Use **Pause table bookings** when new bookings must stop. The status changes to Paused. Both clients retain a notice and existing booking controls. **Enable table bookings** restores eligible slots under the same hours, closures and advance-booking rules.

## What remains possible during a pause

Viewing existing reservations, permitted cancellations/declines, check-in, staff no-show release and within-session staff moves continue. New requests, walk-ins, waiting-list joins, offer acceptance and cross-session rescheduling are refused, including direct/stale API requests and staff attempts. No new waiting-list offers are generated. Existing offers keep their original deadlines and may expire; re-enabling does not revive expired offers or automatically offer seats merely because they are free.

The switch is audited and stored per club. Missing settings default to enabled for compatibility. Changes to other membership/policy forms do not reset it.

## Personal-laptop deployment

Pull `main` safely, use Node 22 and `npm ci`; retain existing private settings, provider accounts, owner and scheduler secrets. Follow [START_HERE.md](START_HERE.md) and [PERSONAL_LAPTOP_LAUNCH.md](PERSONAL_LAPTOP_LAUNCH.md) for missing CLI sessions and the review-before-apply sequence for genuinely pending migrations. Do not reset the database or repeat bootstrap.

```bash
npm run check
npm run test:edge
npm run deploy:backend
npm run deploy:platform
```

The website's Git build can update its UI automatically; verify the provider build and served release, or use `npm run deploy:club` when needed. The switch is enforced live only after the backend update. Deploying `club-api`, `club-jobs` and `club-public` refreshes command enforcement, scheduled offer behavior and public status. No server secret rotation is needed. The separate app Worker also needs its release; shared source does not establish that it has deployed.

## Owner acceptance

Keep the owner in one browser profile and a labelled test member in another. Enable, confirm an eligible session appears, and make one booking. Pause as owner; refresh the member view and confirm the booking remains, new-booking/waiting controls are unavailable and an allowed cancellation still works. Re-enable and confirm booking opens again. Close a future test date and confirm it is unavailable in booking and reflected in the calendar; enabling must not override that closure. Use [the membership guide](MEMBERSHIP_WORKFLOW.md#testing-with-one-gmail-inbox) for Gmail aliases. Record non-secret outcomes in [DEPLOYMENT_STATUS.md](DEPLOYMENT_STATUS.md); no real member import is required.

## Next action: admin and member booking test

**If you saw `Cannot read properties of undefined (reading 'find')`:** a reproduced compatibility bug occurs when older saved club data lacks the newer holiday collection. The corrected code supplies that known default without resetting records. Pull the latest source and deploy the backend update described above, then update the separate app and reload the website before retrying once. No new SQL migration, database reset, repeat bootstrap or manual replacement of club JSON is needed for this fix. The previously pending booking-v2 migration remains a separate prerequisite. If the error persists or occurred in a different section, record the section/button, deployment revision and exact sanitized error; the error text alone does not identify every possible cause.

Use this as the next owner task after pulling the latest `main`. Tick an item only after you observe its expected result. Earlier source/CI checks do not complete these live tests.

### Before testing

- [ ] On the personal laptop, finish or confirm the backend/app update described above. Review genuinely pending migrations first, including `202612010001_booking_v2_guard.sql`; use the [launch guide](PERSONAL_LAPTOP_LAUNCH.md#3-apply-database-migrations--choose-one-route) and its review-before-apply process. Do not reset the database or repeat owner bootstrap. This switch itself needs no new migration.
- [ ] Confirm the website and separate app are serving the intended releases. The latest recorded observations are in [DEPLOYMENT_STATUS.md](DEPLOYMENT_STATUS.md); amend those with the outcome rather than assuming a Git push deployed the functions or app.
- [ ] Keep your existing owner/admin account in a normal browser window. Open the **same website** in an incognito window or a separate browser profile for the test member: https://table-tennis-ireland.ttclubsie.workers.dev/#club-portal.
- [ ] Reuse the test member already registered. If another is needed, use email/password signup with an alias such as `yourname+member2@gmail.com`, preserving the exact base Gmail spelling. Verify the email in the member's browser profile and sign in with the full alias. Do not use Continue with Google to create a different test identity. [Alias instructions](MEMBERSHIP_WORKFLOW.md#testing-with-one-gmail-inbox).
- [ ] Use labelled test records and a normal open session within fourteen days, more than two hours in the future. This allows both initial booking and cancellation testing. No actual payment, new Gmail mailbox or real junior record is needed.

### First test: follow in this order

| Done | Who | Action | Expected result |
| --- | --- | --- | --- |
| [ ] | Member | If shown, submit **Apply to join the club** once with valid required details and policy consent. If already submitted, continue. | One club profile exists. The same application form appearing across tabs does not mean separate applications. |
| [ ] | Admin | In **People & memberships**, create/select a test membership type and assign a period to that applicant covering the selected session date. Leave acknowledgement unchecked initially. | Membership is recorded. Do not create another offline player for the same applicant. Payment status may remain unpaid; no payment is taken. |
| [ ] | Admin | Review **Timetable** weekly hours/one-date changes. In **Sessions & hall**, review holiday decisions and any closures for the test date. | The chosen date is open. Imported holiday candidates still need an Open/Close decision. |
| [ ] | Admin | Open **Management → Table booking availability** and select **Enable table bookings**. | Status is Enabled and dated opening sessions are populated/refreshed. Do not publish duplicate manual sessions for these same hours. |
| [ ] | Admin | In **Table bookings**, select the test session and expand **Edit table layout**. | Tables 1–6 are held for coaching and tables 7–12 are reservable, with two places each, according to the agreed layout. |
| [ ] | Member | Select **Refresh club data**, open **Table bookings**, select the same session and book one free place. For this first booking leave the optional partner blank. | Booking confirms immediately and appears in **My bookings**. No admin approval is required. |
| [ ] | Member | Try to reserve another place for the same player in that session. | The interface prevents it or the server refuses the duplicate; no second place is acquired. |
| [ ] | Admin | Select **Pause table bookings** in Management. | Status changes to Paused. The existing reservation remains on record. |
| [ ] | Member | Refresh club data and reopen the same session. | A pause message appears; new-booking and waiting-list join controls are unavailable. The existing reservation remains visible. |
| [ ] | Member | Cancel the existing booking while more than two hours remain, confirming cancellation when asked. | Cancellation succeeds during the pause. It does not create a new waiting-list offer while paused. |
| [ ] | Admin, then member | Admin selects **Enable table bookings**. Member refreshes and opens the session. | Eligible free places become bookable again. No duplicate weekly hours or revived expired offers are created. |

### Follow-up tests after the first sequence passes

- [ ] **Partner:** book a completely free table with a synthetic partner name. Both places are held together; a second test member cannot take the partner's place. Cancel the group and confirm both places release.
- [ ] **Waiting list:** use a dedicated test session, fill its reservable places and join as a second test member. With bookings enabled, cancel a place and confirm the next waiting member receives an offer that can be accepted or declined. Do not fill real club sessions just for this test.
- [ ] **Notifications and expiry:** verify in-app notices, sixty-minute offer expiry and scheduled processing. Treat actual email delivery as a separate provider/scheduler acceptance check; queued notices alone are not delivery evidence.
- [ ] **Closure precedence:** close a future test date using a holiday decision or hall closure. Confirm booking is unavailable and public/subscribed calendars reflect the closure; pausing and enabling must not reopen that date. Restore only the temporary test closure afterwards.
- [ ] **Check-in:** during its allowed window, check in a booked test player; staff can release an unchecked place only from ten minutes after session start. Booking check-in and an attendance visit remain separate records.
- [ ] **App synchronization:** after updating the separate app release, view a website-created booking in the app, and verify pause/resume changes reach both clients after refresh. A synthetic browser workspace does not prove shared persistence.
- [ ] **Permissions:** confirm the ordinary member cannot change the switch, timetable or another family's records. Verify access-manager revocation on a subsequent request using a separate test manager if available.

### Record the outcome

Complete this summary and record non-secret results in DEPLOYMENT_STATUS.md. Do not paste passwords, verification links, tokens, private member details or raw private API payloads into Git. If something fails, capture the step, role, time and exact error; do not repeatedly submit the same failed booking.

| Item | Result |
| --- | --- |
| Test date/time (Europe/Dublin) | Pending |
| Deployment/migration prerequisites checked | Pending |
| Member application and membership assignment | Pending |
| Opening sessions and table layout | Pending |
| Booking and duplicate prevention | Pending |
| Pause, preserved booking and cancellation | Pending |
| Re-enable | Pending |
| Partner / waiting list / closures / check-in / app sync | Pending; record separately |
| Exact error and step, if any | Reported: `Cannot read properties of undefined (reading 'find')`; exact triggering section/button pending confirmation. Compatibility fix and retry instructions are above. |

After the live results are recorded, update OpenSpec tasks 28.9/28.10 according to what actually passed; do not mark either complete merely because this checklist was created.
