## ADDED Requirements

### Requirement: Runtime feature availability
Access managers SHALL change audited club switches for news, public calendar, event archive, member sessions/hall, membership applications and the Google sign-in button. Missing switches SHALL mean enabled for historical stores. Disabling SHALL retain records and permit staff administration; closed applications SHALL reject self-service adult, junior and trial applications on the server. Booking SHALL retain its separate pause/history rules. Google visibility SHALL NOT configure an OAuth provider.

#### Scenario: An application is paused after a page loads
- **WHEN** a signed-in visitor submits a self-service application after management disables applications
- **THEN** the authoritative command refuses it without creating a player or work item

### Requirement: Email-bound management invitations
Access managers SHALL invite an adult by email with explicit permissions and a seven-day expiry, revoke pending invitations and inspect their status. Acceptance SHALL require the current verified Auth email to match, explicit adult acceptance, and the issuer to retain access permission. An invitation link SHALL identify an invitation without serving as a bearer credential. Accepted permissions SHALL replace rather than silently union with existing grants; owner grants SHALL remain immutable. Invitation messages SHALL use the existing bounded delivery queue and contain no member data.

#### Scenario: Invitation is forwarded or revoked
- **WHEN** a different email account accepts, or the invitation expires, is revoked, was used, or its issuer loses access
- **THEN** acceptance grants no new access

#### Scenario: Unregistered invitee accepts
- **WHEN** the invitee creates and verifies their own account, opens the club invitation and explicitly accepts as an adult
- **THEN** one club profile and the selected current club permissions are committed atomically, without creating a paid membership

### Requirement: Shared authorized command service
The website and app SHALL use the same authoritative club command service for operational mutations. The server SHALL derive identity from verified authentication, check current permissions/guardian links, validate domain rules and atomically commit a revision. Clients SHALL NOT choose an acting identity or upload authoritative state. Direct authenticated access to private command-store rows SHALL be denied.

#### Scenario: Concurrent or stale management updates
- **WHEN** a command uses a stale revision or races another commit
- **THEN** the service rejects the conflicting update without overwriting the accepted state and returns a refresh/retry path

#### Scenario: Repeated network submission
- **WHEN** an authenticated actor retries the same logical request identifier
- **THEN** the service does not duplicate the mutation, attendance, payment or notification and returns the current permitted state

#### Scenario: Private content appears in audit history
- **WHEN** an access manager without coaching access views an audit response
- **THEN** private notes/reflections are redacted and general access-management permission does not reveal those bodies

### Requirement: Club management group
The system SHALL allow authorized Leeside admins to invite, add, remove, and assign permissions to individually authenticated members of a Leeside management group. Permissions SHALL support membership management, club administration, content editing, event organization, and communications management, scoped to Leeside and enforced server-side. Membership managers SHALL be able to create/configure membership types, add players, manually assign/renew/correct membership type, start/end dates and status, and record external payments without a payment gateway. Membership-group access SHALL NOT implicitly grant role-management or platform/cloud access.

#### Scenario: Membership manager creates or updates a membership
- **WHEN** an authenticated group member with membership-management permission creates a membership type or assigns, renews or corrects a player's membership
- **THEN** the system validates and saves the club-scoped change with previous/new values, acting individual and timestamp, and applies the existing optional acknowledgement email choice

#### Scenario: Membership permission is revoked
- **WHEN** an authorized admin revokes a group member's membership-management access
- **THEN** subsequent membership updates are refused while historical changes retain the original actor attribution

#### Scenario: Group membership changes during operation
- **WHEN** an authorized access manager grants or revokes a member's club permissions after launch
- **THEN** subsequent server requests use the current grants without redeployment, reinstall or waiting for the member to sign in again; cached controls cannot authorize a revoked action

#### Scenario: Initial owner bootstraps management
- **WHEN** the operator provisions the first authorized club admin
- **THEN** that admin can invite or grant existing members further permissions at runtime, and a complete committee name/email list is not required to build or deploy the app

#### Scenario: Admin delegates table booking management
- **WHEN** an authorized access manager grants table-booking-management permission to a club maintainer
- **THEN** the maintainer can publish table availability, review/approve/reject requests and manage permitted cancellations for that club without automatically gaining membership, payment-correction, role-management or platform access

#### Scenario: Admin invites a content editor
- **WHEN** a Leeside admin with access-management permission invites a person and assigns content-editing permissions
- **THEN** the accepted invitation grants only the assigned Leeside permissions and records the acting admin, recipient, scope, and time

#### Scenario: Editor manages club content
- **WHEN** an authorized content editor changes Leeside branding, photographs, news, or other permitted website content
- **THEN** the system updates the canonical Leeside records without granting membership, payment, or role-management permissions

#### Scenario: Organizer manages events
- **WHEN** a Leeside group member with event-management permission creates or updates a calendar event, recurring session, or camp
- **THEN** the system applies the permitted changes to Leeside's website and app context and provides the published event's sharing link

#### Scenario: Communications manager sends an announcement
- **WHEN** a Leeside group member with communications permission selects an eligible audience and sends an announcement
- **THEN** the system applies consent and recipient rules and records the sender and delivery outcomes without granting unrelated club permissions

#### Scenario: Admin removes a group member
- **WHEN** an authorized Leeside admin removes a group member or revokes a permission
- **THEN** subsequent requests lose the revoked access while the person's account, unrelated club relationships, and audit history are preserved

#### Scenario: Club group attempts platform administration
- **WHEN** a Leeside group member attempts to manage another club, platform-owner permissions, repository access, or cloud accounts using their club role
- **THEN** the club role grants no authority for those actions

### Requirement: Unified administration
Authorized club admins SHALL manage app club content, user access, guardian links, memberships, bookings, tournaments, matches, communications, shared work and club settings inside the app. Independent club websites MAY link to those app management routes; their own content administration remains separate unless an explicit integration is implemented.

#### Scenario: Admin accesses management area
- **WHEN** an authenticated user with the required admin permission opens a management function
- **THEN** the system displays the relevant records and permitted actions

#### Scenario: Non-admin accesses management area
- **WHEN** a user without the required admin permission requests a management function
- **THEN** the system refuses access

#### Scenario: Admin uses either management entry point
- **WHEN** an authorized admin follows an independent club website's link into app management
- **THEN** the app authenticates the user, checks club permissions and updates canonical app records without promising to edit the website's own content

#### Scenario: Multi-club admin switches context
- **WHEN** an admin who holds roles in more than one club switches management context
- **THEN** the system updates the visible portfolio and permitted actions to the selected club and does not mix data between clubs

### Requirement: Shared club operations across pilot channels
The retained Leeside website and app SHALL provide routes to club table/hall management, communications and membership management backed by the same canonical services and current permissions. A shared interface or protected app route MAY be used; a second operational database, notification queue or membership copy SHALL NOT be created. Club managers SHALL be able to grant/revoke relevant permissions at runtime and changes SHALL apply to subsequent requests through either channel. This pilot integration SHALL NOT require a generic hosted website service for future clubs.

#### Scenario: Membership changed through either channel
- **WHEN** a permitted manager updates a membership via the website's management entry or app
- **THEN** both channels read the same updated record and acknowledgement choice, with one audit event and no duplicated email merely because two interfaces display it

#### Scenario: Communication created from the website
- **WHEN** a permitted manager sends an announcement through the website management entry
- **THEN** the canonical app notification/outbox workflow applies its audience, consent, guardian routing and delivery history without a separate website send

### Requirement: Administrative audit history
The system SHALL retain an audit history for security-sensitive and member-affecting administrative changes, including the acting user, action, affected record, time, and prior and new values where applicable.

#### Scenario: Admin changes a member record
- **WHEN** an admin changes membership, guardian linkage, role, payment, tournament, match, or development access data
- **THEN** the system creates an audit entry that the acting admin cannot edit

### Requirement: Club data boundary
Every non-public operational record SHALL belong to an explicit club, and data access SHALL be restricted to the relevant club even while only one club is active.

#### Scenario: Request references another club boundary
- **WHEN** an authenticated request attempts to read or change operational data outside the user's authorized club
- **THEN** the system refuses the request and discloses no data from the other club

### Requirement: Personal data administration
Authorized management members with policy-management permission SHALL be able to add, update and publish club safeguarding/privacy contacts, policies, reporting instructions, guardian-verification guidance and approved retention/access settings at runtime with revision history. Missing values SHALL be shown as unconfigured, never invented; collecting live junior/private data still requires appropriate published information and access controls. Policy editing SHALL NOT automatically grant permission to read all private coaching records.

#### Scenario: Management publishes club policies
- **WHEN** a permitted manager adds or updates safeguarding/privacy contacts and policy text
- **THEN** the app publishes approved public fields, records the author/version/date and applies separately authorized access/retention settings without redeployment

### Requirement: Personal data request handling
An authorized admin SHALL be able to locate personal data for correction, export, retention review, or deletion handling, subject to legal and safeguarding retention obligations.

#### Scenario: Valid personal data request
- **WHEN** an authorized admin starts a verified personal-data request for a member
- **THEN** the system identifies the member's relevant stored data and records the request for accountable handling

### Requirement: Shared admin work ownership
The system SHALL allow a configurable group of individually authenticated club admins to view, claim, assign, release, comment on, and resolve shared operational alerts without using a shared login.

#### Scenario: Admin claims an alert
- **WHEN** an authorized admin claims an unassigned membership, attendance, payment, notification, or data-quality alert
- **THEN** the system assigns it to that admin while keeping its status visible to the rest of the admin group

#### Scenario: Admin reassigns work
- **WHEN** an authorized admin reassigns a claimed alert to another eligible admin and supplies a note where required
- **THEN** the system updates ownership and retains the prior owner, acting admin, time, and note in history

#### Scenario: Admin resolves shared work
- **WHEN** an authorized admin records the required outcome and resolves an alert
- **THEN** the system closes it for the team while retaining ownership, comments, actions, and resolution details

#### Scenario: Two admins act concurrently
- **WHEN** two admins attempt a conflicting ownership or resolution update
- **THEN** the system accepts one current update, rejects or refreshes the stale action, and prevents silent loss of either admin's work

### Requirement: Usable management workspace
The club management workspace SHALL help authorized staff find and complete routine work quickly while remaining a presentation layer over the shared command service. It SHALL open on a read-only overview of the actor's permitted records (for example today's sessions, pending table requests, memberships expiring soon, open work items and attendance needing follow-up), provide persistent area navigation that adapts from desktop sidebar to a scrollable mobile bar, offer search/filter for long player and membership lists, show helpful empty states that point to the next setup step, and use consistent visual styling, labels and status indicators. The overview and navigation SHALL only show counts and records the actor is permitted to see, SHALL NOT bypass server-side authorization, SHALL NOT alter command, validation or booking rules, and SHALL NOT present synthetic data as live.

#### Scenario: Manager opens the workspace
- **WHEN** a signed-in manager with the relevant permissions opens the workspace
- **THEN** they see an overview of current counts and next actions drawn from permitted state, with shortcuts to the matching areas

#### Scenario: Limited-permission user
- **WHEN** a player, guardian or coach without membership or management permission opens the overview
- **THEN** counts and lists that depend on missing permissions are not shown and no private member, payment or note data is revealed

#### Scenario: New club with no records
- **WHEN** a newly bootstrapped club has no sessions, players or membership types
- **THEN** the overview shows plain empty states naming the next setup action instead of blank panels or misleading zero metrics

#### Scenario: Find a player
- **WHEN** a membership manager types part of a name into the people search
- **THEN** the list narrows without changing any record, and clearing the search restores the full list

#### Scenario: Small screen and keyboard use
- **WHEN** the workspace is used at 320 pixel width or only by keyboard
- **THEN** navigation, forms and lists stay reachable with visible focus and no horizontal page scrolling
