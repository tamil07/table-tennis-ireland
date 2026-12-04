# Opening hours and the table booking switch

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
