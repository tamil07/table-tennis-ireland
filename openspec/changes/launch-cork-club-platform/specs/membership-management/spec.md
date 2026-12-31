## ADDED Requirements

### Requirement: One application entry and independent membership editors
New signed-in visitors SHALL have a single application entry on Overview; other areas SHALL offer a return to it without duplicating the application form. Submitted applicants SHALL see pending next steps rather than another application. Guardian child registration, contact preferences and trial registration SHALL be reachable from Overview. Membership staff SHALL choose a people, period or type list and its independent editor without unrelated membership editors competing on the screen. Existing renewal, snapshot, validation and form-reset rules SHALL remain unchanged.

#### Scenario: Applicant follows a booking deep link
- **WHEN** a new account opens booking before applying
- **THEN** the page explains registration is required and provides one action to Overview while retaining the booking destination for later navigation

### Requirement: Separate player, account, membership type and period workflows
The interface SHALL explain that a staff-added club player is not an authentication account. It SHALL support creating an adult without guardian fields, require an eligible guardian for a junior, and distinguish adding a new record from editing an existing record. Successful saves SHALL reset only the submitted editor; failed saves SHALL preserve its input.

#### Scenario: Staff creates an adult
- **WHEN** a membership manager enters an adult name without selecting a guardian
- **THEN** the valid player record can be saved, without inventing login credentials, and the editor returns to add-new mode

#### Scenario: Staff edits then adds another record
- **WHEN** a manager finishes or cancels editing a player or membership type
- **THEN** the next add-new action creates a distinct record rather than overwriting the previously selected one

### Requirement: Period integrity and distinct renewal
Renewal SHALL create a new membership period linked to the preceding period, retaining its dates, financial metadata and agreed type snapshot. Correction SHALL target an existing period and preserve its type snapshot when the type has not changed. Retiring a catalogue type SHALL prevent new assignments while permitting correction/cancellation of its existing periods. Active non-trial periods for the same player SHALL NOT overlap regardless of payment status; trials may coexist during conversion to a regular membership. Dates remain manually editable within these constraints.

#### Scenario: Renew after a catalogue change
- **WHEN** a manager renews a membership after the type price or duration changes
- **THEN** the new period uses the current terms and the preceding period remains unchanged

#### Scenario: Correct an old period
- **WHEN** a manager corrects an existing period whose type has changed or been retired
- **THEN** its agreed snapshot is preserved unless explicitly correcting its type, and a missing period identifier is refused rather than creating a substitute

#### Scenario: Record an unpaid period
- **WHEN** no money has been received
- **THEN** a payment-received date is optional; recording a positive amount requires a valid received date

#### Scenario: Repeated self-service trial
- **WHEN** a person already has a paid period, a previous trial or a departed relationship
- **THEN** they cannot grant themselves a fresh trial and management must resolve eligibility or extend the existing trial

### Requirement: Membership application
The system SHALL capture a membership application with the applicant details, membership type, required consent, and responsible guardian details when the applicant is a junior.

#### Scenario: Complete application
- **WHEN** an applicant submits all required valid information and consent
- **THEN** the system records the application as pending and confirms receipt

#### Scenario: Incomplete application
- **WHEN** an applicant omits required information or consent
- **THEN** the system does not submit the application and identifies the fields requiring attention

#### Scenario: Applicant follows a club sign-up link
- **WHEN** a person scans Leeside's public sign-up QR and opens the platform app or responsive web flow
- **THEN** the system selects Leeside as the application club and asks the person to sign in or create a platform account before submission

#### Scenario: Applicant enters a club join code
- **WHEN** a signed-in person enters a valid public Leeside join code in the platform app
- **THEN** the system opens the same Leeside application flow without treating the code as proof of membership or privileged access

#### Scenario: Parent applies for a junior
- **WHEN** a parent or guardian uses the sign-up flow for a child
- **THEN** the system creates or links the junior profile under the responsible adult's account and submits the application with the required guardian consent

### Requirement: Pending applicant and trial status
A submitted application SHALL remain distinct from paid/active membership. Eligible verified users SHALL be able to self-register for a trial, with a designated guardian registering a junior. Leeside's default trial SHALL last one calendar month from successful trial registration, with no default visit cap, replacing the earlier two-visits/14-day proposal. Authorized membership managers SHALL be able to change the default duration and extend/correct individual trial end dates at runtime with audit history. Existing trial end dates SHALL remain unchanged by default-setting edits unless explicitly amended. Calendar-month arithmetic SHALL use Europe/Dublin dates and clamp to the last valid day of a shorter ending month. A trial SHALL NOT require manual coach approval to activate once required registration/guardian checks pass, nor imply payment.

#### Scenario: Player registers for a trial
- **WHEN** a verified adult or designated guardian completes required valid trial registration
- **THEN** the system records trial start/end dates using the current configured duration and makes eligible trial participation available without creating paid membership

#### Scenario: Management changes trial duration
- **WHEN** a permitted membership manager changes the default duration after launch
- **THEN** future registrations use the new duration and existing trials retain their recorded end dates unless explicitly amended

#### Scenario: Application submitted without automatic membership
- **WHEN** a new player submits a complete application
- **THEN** the system marks the application pending and does not grant active-member entitlements

#### Scenario: Trial access is enabled
- **WHEN** the club allows trials and an eligible verified applicant receives a trial pass
- **THEN** the system records its validity period or visit limit and clearly labels it as trial access rather than paid membership

#### Scenario: Trial limit reached
- **WHEN** an applicant has exhausted the configured trial validity or visit allowance
- **THEN** the system stops granting trial entitlements until an authorized admin extends or resolves the application, while retaining later physical attendance with no-current-membership classification and staff follow-up

#### Scenario: Trial participant books a session
- **WHEN** a trial participant requests a booking
- **THEN** the system permits only occurrences explicitly marked trial-eligible and does not grant ordinary member entitlements

#### Scenario: Admin extends a trial
- **WHEN** an authorized admin extends a trial after supplying a reason
- **THEN** the system records the new visit/date limit, acting admin, reason, and previous limit in audit history

#### Scenario: Junior receives a trial
- **WHEN** a junior applicant is granted a trial
- **THEN** the system requires an active guardian relationship and routes trial communications and permitted actions through the designated guardian

### Requirement: Membership lifecycle
An authorized club admin or individually authenticated member of the club's management group with membership-management permission SHALL be able to manually create, assign, renew and correct a member's membership type, start date, end date and status, including pending, active, expired and cancelled. Every change SHALL be attributed and timestamped. References to authorized membership admins in this capability include these permitted group members; unrelated group permissions SHALL NOT grant membership access.

#### Scenario: Admin activates membership
- **WHEN** an authorized admin records a valid membership period and marks the membership active
- **THEN** the system stores the new status, period, acting admin, and change time

#### Scenario: Invalid membership dates
- **WHEN** an admin enters an end date earlier than the start date
- **THEN** the system refuses the update and identifies the date error

#### Scenario: Player attends before payment is recorded
- **WHEN** a recognized player has no active membership period yet
- **THEN** the system keeps the player account and attendance history available while classifying attendance as no membership

#### Scenario: Unauthorized membership update
- **WHEN** a user without membership-management permission attempts to change a membership
- **THEN** the system refuses the update

### Requirement: Configurable membership types
The system SHALL allow an authorized club admin or permitted membership-management group member to create and manage club-specific membership types, durations, prices, attendance entitlement and active status at any time, including after launch, without a software deployment. An empty initial catalogue SHALL be supported; the initial product catalogue is not a prerequisite to building or deploying the app. Historical assignments/payments SHALL remain unchanged by later catalogue edits.

#### Scenario: Catalogue configured after launch
- **WHEN** a membership manager creates the first type or edits an existing type after deployment
- **THEN** valid changes become available immediately for future assignments while an empty catalogue displays a clear setup state instead of invented prices

#### Scenario: Admin creates a membership type
- **WHEN** an authorized admin supplies valid details for a new membership type
- **THEN** the system makes the type available for member assignment and records the acting admin and change time

#### Scenario: Retire a membership type
- **WHEN** an authorized admin deactivates a membership type already used by historical memberships
- **THEN** the system prevents new assignment while preserving existing and historical member records

#### Scenario: Membership price changes
- **WHEN** an authorized admin changes a membership type's price or duration
- **THEN** the new configuration applies only to later assignments or renewals and does not rewrite historical membership or payment records

### Requirement: Admin-managed members
An authorized club admin SHALL be able to add a member and manage their profile, guardian relationships, membership type, start date, end date, and status.

#### Scenario: Admin adds a member
- **WHEN** an authorized admin submits the required valid member and membership details
- **THEN** the system creates the member record and an auditable membership assignment

#### Scenario: Admin updates membership details
- **WHEN** an authorized admin changes a member's membership type, dates, or status
- **THEN** the system saves the change and retains the prior values, acting admin, and change time

### Requirement: Manual payment record
An authorized club admin SHALL be able to record against a specific membership that a payment was received outside the platform, including amount, currency, date, method, external reference or note, payment status, and acting admin, without processing money or storing personal bank-account credentials.

#### Scenario: Record offline payment
- **WHEN** an authorized admin enters the required details for a payment received outside the platform
- **THEN** the system attaches an auditable payment record to the relevant membership and identifies the admin who confirmed receipt

#### Scenario: Record unpaid or partial membership
- **WHEN** an authorized admin creates or updates a membership whose amount is unpaid, partially paid, paid, or waived
- **THEN** the system stores that payment status independently from the membership dates and attendance history

#### Scenario: Set dates after external payment
- **WHEN** an authorized admin confirms an external payment and enters the agreed membership start and end dates
- **THEN** the system stores the payment record and membership period without contacting a bank or payment gateway

#### Scenario: Correct a payment record
- **WHEN** an authorized admin corrects a manual payment record
- **THEN** the system preserves who made the correction, when it occurred, and the previous values

### Requirement: Renewal status
The system SHALL identify memberships approaching their configured end date and memberships that have expired.

#### Scenario: Membership enters renewal window
- **WHEN** an active membership reaches the club-configured renewal-notice window
- **THEN** the system marks it due for a renewal notification without changing it to expired early

#### Scenario: Membership expires
- **WHEN** the configured membership end date passes without renewal
- **THEN** the system marks the membership expired and retains its history

### Requirement: Player name parts
The system SHALL record each person's first name, second name (surname) and optional nickname separately, wherever a person's name is entered: applying to join, subscribing to event emails, adding a child, recording an adult guest, editing a player, and editing a member's own profile. The full name shown in lists and screens SHALL be derived from the first and second name. A nickname is what the person goes by and SHALL be optional. When either the first or second name is entered, both SHALL be required. Existing people recorded only with a full name SHALL remain valid; their names are split for editing only when next edited.

#### Scenario: Add a player with a nickname
- **WHEN** a manager enters first name "Asha", second name "Kelly" and nickname "Ash" for a player
- **THEN** the system stores all three parts and derives the full name "Asha Kelly"

#### Scenario: Refuse a player with only one name part
- **WHEN** a manager enters a first name but leaves the second name blank
- **THEN** the system refuses the save and asks for both names

#### Scenario: Member edits own profile
- **WHEN** a member updates their own first name, second name or nickname
- **THEN** the system saves the change and shows the updated full name across the club

#### Scenario: Keep existing single-name players valid
- **WHEN** an existing player recorded only with a full name is viewed or renewed without editing the name
- **THEN** the system keeps that name and does not require the new parts

### Requirement: Mobile number and date of birth
The system SHALL record a person's mobile number in international format (country code followed by the number). Forms SHALL offer a country-code dropdown, defaulting to Ireland (+353), and a national number field. Numbers SHALL be checked before saving. Mobile numbers are contact details only; they SHALL NOT enable SMS sign-in while that is disabled.

The system SHALL record a date of birth. It is optional for adults and SHALL be required when a guardian registers a junior. A date of birth SHALL be a valid calendar date that is not in the future. Date of birth SHALL be visible only to people with membership management permission and to the person themselves; other members SHALL see age group only.

#### Scenario: Adding a mobile number
- **WHEN** a member selects Ireland and enters "087 123 4567"
- **THEN** the system stores "+353871234567"

#### Scenario: Refusing an invalid number
- **WHEN** a member enters a number that is too short for the chosen country
- **THEN** the system refuses the save and asks for a valid number

#### Scenario: Junior requires a date of birth
- **WHEN** a guardian registers a child without a date of birth
- **THEN** the system refuses the registration and asks for the date of birth

#### Scenario: Under-18 entered as an adult refused
- **WHEN** a manager saves a person under 18 as an adult, with a date of birth
- **THEN** the system refuses the save and asks for the person to be registered as a junior player through their guardian's account

#### Scenario: Junior over 18 refused
- **WHEN** a guardian registers a junior whose date of birth shows they are 18 or over
- **THEN** the system refuses the registration and asks for an adult account instead

#### Scenario: Irish mobile validation
- **WHEN** a manager enters an Irish number with the Ireland (+353) code
- **THEN** the system accepts ten digits starting 083, 085, 086, 087 or 089 (or the equivalent +353 form, with or without spaces and hyphens) and stores +353 followed by nine digits
- **AND** refuses any entry containing letters, a wrong length, or a prefix that is not a mobile prefix, with a message giving an example

#### Scenario: Other countries
- **WHEN** a manager enters a number for another country code
- **THEN** the system accepts digits only, six to fourteen after the country code, with no leading zero

## Decision record: joining waits for club setup (6 December 2026)

- **Why a privacy and policy notice is required:** joining collects personal details, including children's details for junior members. The club must state what it does with them before it collects them, and its safeguarding policy applies from the first step.
- **Policy text is suggested, not published:** the owner's form starts with the club's existing published policy text (the Policies page). The owner reviews it and saves it as the club's approved text. Nothing is published automatically.
- **Applications wait for setup:** the join form is hidden until the privacy contact and the approved policy text are saved. Applicants see "Applications open soon" instead of a configuration error.
- **Owner steps:** Management, Public safeguarding and privacy information: enter the privacy contact, the safeguarding contact, and review and save the policy text.

## Decision record: policy tick box is required (7 December 2026)

- Applying needs the applicant's own tick on "I accept the published club application/privacy policy". The tick box is marked required on the form, and the message says to tick it.
- A club whose privacy information is not yet published gets a separate message: applications open once it has.
- The default is not ticked: consent must be given by the person, not assumed.


## Decision record: approval and membership period are separate (7 December 2026)

- Approving an application (Edit person, saved as a player) opens table booking. It does not create a membership period.
- The club sets a membership period (dates, plan, payment) afterwards, from Membership periods.
- The People list shows two prompts: "Application waiting for approval" for pending applicants, and "Approved · membership period not set up yet" for players with no period.
- Open for the next change: a dedicated Applications list with Approve and Decline buttons, so the owner doesn't need Edit person to approve.


## Decision record: membership period dates follow the membership type (7 December 2026)

- Creating a membership period starts on the chosen start date (default: today) and ends on the last day of the period, inclusive. A 6-month type starting 7 December 2026 ends 6 June 2027.
- Changing the membership type or start date updates the end date. The owner can still change the end date by hand.
- Renewal already fills the dates this way; correcting an existing period keeps its saved dates.

## Decision record: membership payment details (7 December 2026)

- "Payment received date" is pre-filled with today when a membership period is created or renewed. Correcting a period keeps its saved date.
- "Person who received the payment or other details" is required on a membership period. The server refuses a period without it.

## Decision record: player records, email and claiming a record (7 December 2026)

- A player record may carry an optional email address for a claim invitation. It is not a login and grants no access. Members never see it.
- Staff create a claim invitation bound to that address and share its protected link manually. Creating the link does not send email in the current pilot. It stays open for 14 days and can be revoked.
- A signed-in person with the same verified email claims the record: their account takes over the record, and bookings, memberships and other references move with it. The claim needs the adult tick and the published privacy policy.
- If the person already has a club record of their own, the claim is refused and management merges the two records. Merging is not built yet.
- Juniors are never claimed this way; their guardian's login manages them.
- Not yet built: sending the invitation by email (the club's email delivery check, task 23.12), and the merge of two records.
