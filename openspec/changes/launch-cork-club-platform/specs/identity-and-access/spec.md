## ADDED Requirements

### Requirement: Private alternate contact preferences
Adults, linked guardians and membership staff SHALL maintain up to five labelled alternate email/mobile contacts and a primary contact preference. These SHALL remain separate from verified Auth identifiers; adding or selecting a contact SHALL NOT verify it, change sign-in, or redirect automated email. Automated pilot email SHALL continue to the verified account or eligible guardian. Unrelated members SHALL receive neither alternate contacts nor the preference.

#### Scenario: Staff selects an alternate email as preferred contact
- **WHEN** staff records an alternate email and selects it for manual follow-up
- **THEN** the preference is retained privately while automated email still uses the verified account address

#### Scenario: Linking offline contact history
- **WHEN** an authorized manager links an unclaimed offline profile to a verified account
- **THEN** both profiles' alternate contacts are retained, conflicting identifiers or more than five combined contacts are refused without data loss, and the target's sign-in email is preserved

#### Scenario: A preferred mobile is removed
- **WHEN** an authorized profile edit removes the selected mobile contact
- **THEN** the manual preference falls back to an available account email, profile mobile or alternate contact without verifying a new identifier or redirecting automatic email

### Requirement: Guardian and offline-account integrity
Family access SHALL apply only to a junior and a currently eligible adult guardian. Adults SHALL NOT acquire guardians through an ordinary player edit. Ordinary edits SHALL NOT convert an independently linked adult, club owner or existing responsible guardian into a junior. Adult applications SHALL include an adult/guardian declaration. Account linking SHALL distinguish a club record from verified authentication, refuse independently authenticated source profiles and verify the target through Auth on the server before transferring history.

#### Scenario: Adult profile has a stale guardian field
- **WHEN** an adult or departed guardian appears in a historical guardian association
- **THEN** that association does not authorize access to another person's private records

#### Scenario: Staff links offline history
- **WHEN** a permitted manager supplies a verified target and a matching unclaimed offline source with a reason
- **THEN** the server checks current Auth ownership, preserves financial/history invariants and refuses merging an already authenticated source

### Requirement: Shared member account
The system SHALL provide one account per person across the national app's web/mobile channels. Independent club websites SHALL link into app authentication rather than require copied platform accounts or receive app credentials.

#### Scenario: Use the same account on both channels
- **WHEN** a registered user signs in with valid credentials through the app's web or mobile experience
- **THEN** the system grants access to the same profile, permissions, and club data

#### Scenario: Invalid sign-in
- **WHEN** a person submits invalid or inactive account credentials
- **THEN** the system denies access without revealing whether a particular account exists

### Requirement: Flexible verified contact methods
The system SHALL store email addresses and mobile numbers as separate contact methods, allow an adult account holder to maintain either or both, identify the primary contact method, record verification independently, and require at least one verified sign-in identifier for independent account access. Email addresses SHALL accept any valid provider and SHALL NOT be limited to Gmail. Mobile numbers SHALL be normalized to international E.164 format.

#### Scenario: Adult registers with email
- **WHEN** an adult or guardian registers with a valid email address from any provider and completes verification
- **THEN** the system links the verified email sign-in identifier to one platform identity without requiring a mobile number

#### Scenario: Adult supplies both contact methods
- **WHEN** an adult adds an email address and mobile number
- **THEN** the system stores and verifies the methods independently and allows the adult to choose a primary contact method without creating another identity

#### Scenario: Mobile sign-in is enabled
- **WHEN** the platform has an approved SMS provider configured and a user requests sign-in with a verified mobile number
- **THEN** the system sends a short-lived one-time code subject to rate and abuse controls and opens the same platform identity used by that person's email login, where present

#### Scenario: Mobile sign-in is unavailable
- **WHEN** SMS authentication is not configured or is temporarily unavailable
- **THEN** the system does not imply that a text was sent and offers another verified sign-in method or a club-assisted recovery path

#### Scenario: Duplicate identifier is entered
- **WHEN** a verified email address or mobile number is already linked to a platform identity
- **THEN** the system directs the person to sign in or recover that identity instead of creating a duplicate account

### Requirement: Google sign-in alongside provider-independent email
The pilot SHALL offer Google OAuth as a convenience sign-in option alongside email/password and email magic-link authentication. Google sign-in SHALL NOT be required, SHALL NOT restrict registration to Gmail addresses, and SHALL resolve to the same platform identity and person profile when the verified email is already known.

#### Scenario: New person continues with Google
- **WHEN** a person completes Google OAuth with a verified email that is not linked to an existing identity or player profile
- **THEN** the system creates one platform authentication identity and proceeds through the normal registration flow without granting club membership automatically

#### Scenario: Existing email user continues with Google
- **WHEN** an existing platform user completes Google OAuth with the same verified email used by their established account
- **THEN** the system links or resolves the Google identity to the existing platform identity and person profile without duplicating club, membership, attendance, match, or coaching history

#### Scenario: Google email matches an unclaimed player profile
- **WHEN** Google returns a verified email that matches an unclaimed player profile or pending application
- **THEN** the system requires the approved account-claim verification before attaching authentication and does not create a parallel player profile

#### Scenario: Google sign-in fails or is unavailable
- **WHEN** Google OAuth is cancelled, fails, or is unavailable
- **THEN** the system displays a safe generic error and continues to offer email/password, magic-link, or recovery options

#### Scenario: Google account lacks a usable verified email
- **WHEN** the Google identity does not provide an email the platform can treat as verified
- **THEN** the system refuses automatic linking and requires another verified sign-in method or assisted recovery

### Requirement: Player profile without independent login
The system SHALL allow a player profile to exist without its own authentication account so that juniors, phone-only applicants during an email-first pilot, and members who do not use digital services can still hold club membership, credentials, attendance, matches, and development records.

#### Scenario: Junior has no personal email or phone
- **WHEN** a guardian registers a junior who has no independent contact method
- **THEN** the system creates the junior player profile under the authorized guardian relationship without inventing login credentials for the junior

#### Scenario: Staff records a player without digital access
- **WHEN** an authorized admin creates a player who currently has no supported verified sign-in method
- **THEN** the player can receive a club relationship and physical attendance credential while self-service remains unavailable until an account is securely claimed

#### Scenario: Existing player later claims access
- **WHEN** the player later verifies an approved email address or mobile number and passes the club's identity-matching process
- **THEN** the system attaches authentication to the existing player profile without replacing its club, membership, attendance, or match history

### Requirement: Data-minimized person profile
The system SHALL collect only information needed for account recovery, club operation, age-appropriate participation, safeguarding, or an explicitly approved club purpose. Core registration SHALL capture the person's name, adult-or-junior classification, applicable guardian relationship, at least one reachable adult contact method, and required policy acknowledgements. Date of birth SHALL be required only where age or junior status must be established. Home address, profile photograph, health information, and additional emergency information SHALL remain optional and disabled unless the club documents a purpose, access rule, and retention period.

#### Scenario: Adult supplies minimum registration data
- **WHEN** an adult registers with a name, one verified email or supported mobile identifier, and the required acknowledgements
- **THEN** the system accepts the account registration without requiring an unnecessary home address, photograph, or second contact method

#### Scenario: Junior application is submitted
- **WHEN** a guardian submits a junior application
- **THEN** the system records the junior's name and necessary age information plus the guardian relationship and verified adult contact without requiring the junior to supply personal contact details

#### Scenario: Club enables additional sensitive information
- **WHEN** a club proposes collecting emergency, accessibility, medical, or other sensitive information
- **THEN** the system requires a documented purpose, restricted permissions, retention rule, and approved wording before enabling those fields for that club

### Requirement: Role-based access
The system SHALL enforce permissions for adult players, parents or guardians, coaches, and club admins on the server, independently of what controls are visible in the interface and independently for each club relationship.

#### Scenario: Authorized action
- **WHEN** an authenticated user requests an action granted to one of their roles
- **THEN** the system permits the action

#### Scenario: Unauthorized action
- **WHEN** a user requests an action not granted to their roles
- **THEN** the system refuses the action and does not disclose protected data

#### Scenario: Role applies only to its club
- **WHEN** a user with a coach or admin role in one club requests the same privileged action in another club where they do not hold that role
- **THEN** the system refuses the action and discloses no protected data from the other club

### Requirement: Multi-club participation
The system SHALL allow one platform identity to have active relationships with multiple clubs at the same time, including different player, coach, guardian, or admin roles in each club.

#### Scenario: Player joins another club
- **WHEN** an existing player is accepted as a member of another club
- **THEN** the system adds a separate club membership to the same platform identity without replacing the player's existing club memberships or history

#### Scenario: Coach works with multiple clubs
- **WHEN** an existing user is granted a coach role by another club
- **THEN** the system adds that club-scoped coach role without extending it to clubs that did not grant the role

#### Scenario: User changes active club context
- **WHEN** a user who belongs to multiple clubs selects a different club in the platform app
- **THEN** the system shows the selected club's permitted content, membership, attendance, match, and coaching context without mixing records from another club

#### Scenario: App shows player's clubs
- **WHEN** a player has a Leeside membership and a membership with a Dublin club
- **THEN** the app's My Clubs view shows both clubs once, including the player's current membership or relationship status for each

#### Scenario: User opens a club from My Clubs
- **WHEN** a user selects one club from My Clubs
- **THEN** the system enters that club context for website links, membership, attendance, tournaments, matches, coaching, communications, and permitted administration

#### Scenario: User follows club website link
- **WHEN** a user selects the public website action from a club context
- **THEN** the system opens that club's verified branded website rather than a generic or different club website

#### Scenario: User signs in through a club website
- **WHEN** a registered person follows an independent club website's app sign-in link
- **THEN** authentication occurs in the app using the same platform identity and opens that club's permitted context without exposing credentials to the website or creating a duplicate account

### Requirement: Independent club membership records
Each player's membership type, dates, payment records, status, attendance entitlement, and renewal configuration SHALL be maintained independently for each club.

#### Scenario: Membership expires in one club
- **WHEN** a player's membership expires in one club while another club membership remains active
- **THEN** the system restricts only the expired club relationship and leaves the other club membership unchanged

### Requirement: Junior and guardian relationship
The system SHALL allow an authorized club admin to link a junior player with one or more responsible parent or guardian accounts, with the relationship and permitted actions scoped to the relevant club where required.

#### Scenario: Guardian views linked junior
- **WHEN** a guardian opens a junior profile to which they are actively linked
- **THEN** the system displays only the junior information and actions permitted to guardians

#### Scenario: Guardian attempts to view an unlinked junior
- **WHEN** a guardian requests information for a junior to whom they are not linked
- **THEN** the system refuses access

#### Scenario: Junior contact is optional
- **WHEN** a guardian registers or manages a junior
- **THEN** the system requires an authorized guardian contact method but does not require or use a junior's personal email address or mobile number


### Requirement: Current authorization for self-service record claims
Self-service record invitations and acceptance SHALL refuse owner/privileged source records, require the issuer's current membership permission and the unchanged invited record address, and check the source against current Auth on the server. An existing Auth source, including phone-only accounts, or failed lookup SHALL prevent commitment. Replays SHALL remain idempotent. Linking SHALL move explicit operational references while retaining historical audit actors and free-text content.

#### Scenario: Invitation source already has a login
- **WHEN** an invitation is issued or accepted for a source with an existing Auth account or an unavailable Auth lookup
- **THEN** the server refuses the operation without granting access or transferring history

### Requirement: Account-context isolation in the workspace
Both clients SHALL discard private snapshots and asynchronous results belonging to a previous account or club context. Initial session reads SHALL NOT override a later Auth event. Late responses SHALL NOT restore prior private records, QR credentials or save/error state after a context switch.

#### Scenario: A staff request returns after an account switch
- **WHEN** a staff request completes after a different account becomes active
- **THEN** the earlier response does not populate that account's workspace or overwrite its current request state
