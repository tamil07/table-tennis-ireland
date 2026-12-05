## ADDED Requirements

Status: confirmed by the club (5 December 2026); calendar part built. Tournament part to follow.

### Requirement: Regular training is always on the public calendar
The public calendar and the subscribed calendar feed SHALL show the regular weekly training from the club timetable at all times, without waiting for a command or the daily job to create dated sessions. A closed date, or a date with a cancelled session, SHALL show as closed or cancelled.

#### Scenario: New club, no changes yet
- **WHEN** a visitor opens the calendar on a club where no timetable change has been saved
- **THEN** the weekly training for the next sixty days shows on the calendar

### Requirement: Tournaments and club events
Staff SHALL be able to publish a tournament or club event with a date, start and end time, venue and description. For each event, staff SHALL choose one of two options for regular training that day:
- **Hall closed for training:** the regular training for that day shows as closed, and bookings for it are listed for staff review.
- **Training open:** the regular training stays on the calendar, with a note that it is open for members who are not playing in the event.

#### Scenario: Tournament closes the hall
- **WHEN** a maintainer publishes a tournament on 12 December with "hall closed for training"
- **THEN** the calendar shows the tournament, and the Wednesday training on 12 December as closed

#### Scenario: Tournament with training open
- **WHEN** a maintainer publishes a tournament on 12 December with "training open"
- **THEN** the calendar shows the tournament and the training, with the note that training is open for members who are not playing

### Requirement: Players see what is happening at the club
A regular player SHALL see, on the same calendar, the training they can attend, the tournaments that are scheduled and whether training is open on each day.

#### Scenario: Regular player plans a visit
- **WHEN** a regular player looks at a day with a tournament and open training
- **THEN** they can see both, and know they can still play training

### Decisions confirmed by the club (5 December 2026)
1. **Hall closed or training open:** chosen per tournament or club event (not always closed).
2. **Tournaments on the calendar:** shown once published, and also visible as drafts to staff where possible.
3. **Public holidays:** always shown as closed on the public calendar, with an admin choice to overwrite (open).

### Build status
- Regular training is built from the club timetable on the public calendar, so it shows without waiting for dated sessions.
- Public holidays show as closed, unless an administrator has set the decision to open.
- Closures show as closed. One-date changes and cancelled dates show as cancelled.
- Backend: the public data carries the timetable and holiday decisions, without private reasons. Needs a backend deploy.
- Still to build: the tournament/club-event form with the "hall closed or training open" choice, and draft visibility for staff.

### Holiday default (5 December 2026)
Every statutory Irish public holiday is closed by default for table booking, the timetable and the public calendar, even before the club has made any decision. An administrator decision overrides the default (open). Booking refuses a closed holiday with the holiday name.
