## ADDED Requirements

### Requirement: Club-wide table booking availability
The club owner and currently authorized access managers SHALL be able to pause or enable table bookings at runtime through Management. Existing clubs without a saved value SHALL default to enabled. Every change SHALL be attributed in audit history. Both website and app SHALL read the same stored setting; the server SHALL enforce it independently of cached or hidden controls.

#### Scenario: Management pauses new bookings
- **WHEN** an authorized manager pauses table bookings
- **THEN** new reservations, walk-ins, waiting-list joins, offer acceptance and cross-session rescheduling are refused for everyone, while existing bookings remain visible and permitted cancellation, decline, check-in, staff release and within-session moves remain available

#### Scenario: Waiting list during a pause
- **WHEN** cancellation, release, decline or scheduled expiry frees a place while bookings are paused
- **THEN** no new waiting-list offer is created, existing offers retain their original deadlines and may expire, and queued offer emails are suppressed while paused

#### Scenario: Management enables bookings again
- **WHEN** the setting is enabled
- **THEN** eligible dated sessions become bookable under their normal window and table allocation rules; the action refreshes dated sessions from the existing opening timetable without inventing weekly hours, lifting holidays or closures, reviving expired offers or cancelling existing bookings

#### Scenario: Unauthorized or stale client
- **WHEN** a member or revoked manager attempts to change the setting, or a stale client attempts to book during a pause
- **THEN** the server refuses the action without modifying bookings

#### Scenario: Consistent public and signed-in status
- **WHEN** bookings are paused
- **THEN** both client workspaces retain a booking area with a clear pause message and access to existing bookings; the public club projection exposes only the boolean availability, and the website displays the pause notice on its next refresh (up to sixty seconds)

#### Scenario: Published hours and closures
- **WHEN** weekly open hours generate dated sessions, or management records a holiday closure or additional hall closure
- **THEN** booking and calendar consumers use the same session/closure records; switching booking on does not override closed dates, including through offer acceptance or cross-session rescheduling

### Requirement: Open table practice, separate from training and coaching
Table booking is for open tables: members who want to play, practise or drill outside the regular training sessions and the coached group. Tables 1–6 are held for the coached group (coaching and the regular sessions). Tables 7–12 are open for members to book for practice and drills. Table booking SHALL NOT replace, change or reserve a place in regular training or coaching, and regular training SHALL NOT appear as a bookable table place.

#### Scenario: Member wants to play outside training
- **WHEN** a member wants to play without joining the regular training
- **THEN** they book an open table (7–12) for a dated session, and the coached tables remain held for coaching

#### Scenario: Regular training is not booked
- **WHEN** a member opens Table booking
- **THEN** they see the open-table places for each session, and the regular training timetable is shown only for information

Source: the club board's booking requirements (file "Leeside Table Booking", prototype and rules, 21–22 November 2026) and the decisions recorded on 22 November 2026. These requirements supersede the table-practice requirements in `specs/booking-management` (see the notes there).

### Requirement: Two places per table
Each reservable table SHALL have exactly two player places for a dated session. Tables 1–6 are held for coaching; tables 7–12 are reservable for practice. A booking SHALL be made by one member, who MAY add a partner for the second place on the same table in the same request. A partner is a named person, not an account, and SHALL NOT count as a player for the one-place rule.

#### Scenario: Member books a table with a partner
- **WHEN** a member books place 1 of Table 8 and enters a partner's name
- **THEN** both places on Table 8 are held by the booking, the partner's name is shown on the second place, and the booking can be cancelled as one unit

#### Scenario: Partner cannot be added to a taken table
- **WHEN** a member asks to add a partner but the other place on the table is already taken
- **THEN** the system refuses the whole booking and keeps the table as it was

### Requirement: One active place per player per session
A player SHALL hold at most one active place (booked, offered or waiting) in a session, including through a guardian-linked child.

#### Scenario: Second place refused
- **WHEN** a player who already has a place in a session requests another place in that session
- **THEN** the system refuses the request and explains the one-place rule

### Requirement: Booking opens fourteen days ahead, and books instantly
Advance booking SHALL open fourteen days before the session start and close when the session starts. A request for a free place SHALL be confirmed immediately.

#### Scenario: Too early
- **WHEN** a member tries to book a session more than fourteen days away
- **THEN** the system refuses the request and says when bookings open

#### Scenario: Instant confirmation
- **WHEN** a member books a free place within the window
- **THEN** the place is confirmed at once, with no approval step

### Requirement: Cancellation and the waiting list
A member SHALL be able to cancel their own booking until two hours before the session starts. After that only staff can cancel. When a booked place is freed by cancellation, release or a declined or expired offer, the place SHALL be offered to the first waiting player for that session. An offer SHALL last sixty minutes, and never past the session start. The offered player accepts or declines. Waiting players SHALL NOT be offered places that were already free when they joined the list. The waiting list closes when the session starts.

#### Scenario: Cancellation offers the place
- **WHEN** a member cancels a booking that has a waiting player
- **THEN** the waiting player is offered the place and notified by email and in the app, and the place is not yet theirs

#### Scenario: Offer accepted
- **WHEN** the offered player accepts before the offer expires
- **THEN** the place is confirmed for them

#### Scenario: Offer declined or expired
- **WHEN** the offered player declines, or the offer expires unanswered
- **THEN** the place passes to the next waiting player, and if there is none, it stays free for walk-ins

#### Scenario: Late cancellation
- **WHEN** a member tries to cancel less than two hours before the session
- **THEN** the system refuses and asks them to contact a maintainer

### Requirement: Check-in and staff release
Players or the booker SHALL check in from one hour before the session until it ends. Check-in is required to keep a booked place past the start. Ten minutes after the session starts, staff SHALL be able to release a booked place that has not checked in. A released place is offered to the waiting list while the session is open; otherwise it becomes available to walk-ins.

#### Scenario: Player checks in
- **WHEN** a booked player checks in before the session ends
- **THEN** the booking is marked checked in and cannot be released as a no-show

#### Scenario: Staff release a no-show
- **WHEN** staff release a booked place ten minutes or more after the start, and it is not checked in
- **THEN** the place is released and the booked player is notified

#### Scenario: Release too early
- **WHEN** staff try to release a place before ten minutes after the start
- **THEN** the system refuses and states the rule

### Requirement: Walk-ins on the night
Free reservable places during a running session SHALL be given to walk-ins on a first-come, first-served basis.

#### Scenario: Walk-in takes a released place
- **WHEN** a walk-in asks for a free reservable place while the session is running
- **THEN** the place is confirmed for them as a walk-in

#### Scenario: Advance booking after start
- **WHEN** a member asks to book a place after the session has started, without the walk-in flag
- **THEN** the system refuses and points them to walk-ins on the night

### Requirement: Closed days stop table booking
Public holidays SHALL close the club for table booking. Any closure that the club adds (for example maintenance, resurfacing or a private hire) SHALL also stop table booking for every session it overlaps. Bookings already on an affected date SHALL NOT be deleted silently; staff resolve them and affected players are notified.

Irish public holidays with a substitute day follow the statutory rule: a Christmas Day or St Stephen's Day that falls on a weekend has a substitute weekday. The 2026 and 2027 dates follow the board's list (Monday 28 December 2026; Monday 27 and Tuesday 28 December 2027).

#### Scenario: Public holiday
- **WHEN** a member tries to book a session on a public holiday
- **THEN** the system refuses and states that the club is closed

#### Scenario: Maintenance closure
- **WHEN** an administrator adds a maintenance closure that overlaps a session
- **THEN** the session cannot be booked, the closure reason is shown to the member, and existing bookings are listed for staff to resolve

#### Scenario: Closure lifted
- **WHEN** the administrator lifts the closure
- **THEN** booking reopens for that session

### Requirement: Scope boundaries
An assistant coach rota SHALL remain out of scope for this version. Booking SHALL remain separate from attendance: booking check-in SHALL NOT create an attendance visit record by itself.

#### Scenario: Attendance is not created by booking
- **WHEN** a booked player checks in
- **THEN** the booking is marked checked in, and attendance is recorded only through the attendance workflow

### Requirement: Booking screen
The booking screen SHALL show the upcoming sessions as day choices with their free-place count, and the selected session as a plan of the tables with two places each. Each place SHALL state, in text, whether it is free, booked, the viewer's own, offered to the viewer, or held for coaching, walk-ins or closure. A member SHALL book by choosing a free place and confirming. The confirmation step SHALL state the cancellation deadline. The screen SHALL offer only the actions the booking rules allow at that moment, and SHALL list the viewer's and their linked children's bookings across all upcoming sessions.

#### Scenario: Book from the plan
- **WHEN** a member chooses a free place on Table 8 and confirms
- **THEN** the place is booked, the plan shows it as theirs, "My bookings" lists it, and the result is announced to assistive technology

#### Scenario: Cancellation deadline shown before booking
- **WHEN** a member opens the booking step for a session starting at 20:15 with a two-hour cancellation rule
- **THEN** the step states that the booking can be cancelled until 18:15

#### Scenario: No action the rules would refuse
- **WHEN** a member's booking is within the cancellation cutoff
- **THEN** no cancel button is shown, and the screen says to ask a maintainer

#### Scenario: Other members' names hidden
- **WHEN** a member who is not staff views a place booked by another family
- **THEN** the place shows "Booked" without the player's or partner's name

## Decision record: readable booking buttons (7 December 2026)

- Each open seat is a full "Book here" button, with a tooltip that names the table and end. The text is never cut to a letter.
- The Book button in the booking window uses the page's green with white text on every screen.

## Decision record: club cancellations are shown once (7 December 2026)

- When the club cancels or releases a member's place, the member sees one line in My bookings, with a "Got it" button.
- Pressing "Got it" marks the message as read on the server (`readAt`), so it does not come back on refresh, on another device or after a later booking.
