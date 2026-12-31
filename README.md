# TT Clubs Ireland

Optional club shop (default off): [seller/buyer flow and personal-laptop release checklist](docs/CLUB_SHOP.md). Product photos and the outside-customer directory require the reviewed `202612310001_club_shop.sql` migration plus all three functions/app update. Keep it off until terms, retention, storage/mail and private acceptance are verified. No gateway or new cloud project is required.

Current public-data cleanup: [timetable, subscriptions, prices and policies](docs/PUBLIC_TIMETABLE_MEMBERSHIP_AND_POLICIES.md). Source/local tests are supplied; owner backend/app release and actual acceptance remain OpenSpec 34.8. Existing contacts and imported news/events are retained.

Latest source audit: [hard-coded values and go-live priorities](docs/HARDCODED_VALUES_AND_GO_LIVE_REVIEW.md). Findings and proposed fixes are tracked in OpenSpec section 33; the audit is historical where superseded by OpenSpec 34–35 and does not complete launch acceptance.

Production review: [production checklist](docs/PRODUCTION_READINESS.md). For club management: [domain/email access and cutover request](docs/DOMAIN_CUTOVER_CHECKLIST.md). Domain preference/forwarding and actual account changes remain pending approval and execution.

**Leeside crest:** public home and secondary pages now use a 136px crest (previously 88px, +54.5%) with responsive sign-in/menu controls. Decision and checks are recorded in OpenSpec section 30.

**New membership/management workflows:** [how to use and release all six improvements](docs/MANAGEMENT_FEATURES.md): single application flow, public practice links, gated app navigation, focused membership editors, runtime feature switches, invitations and private contact preferences. Backend/app deployment and owner acceptance remain necessary.

**Next owner action:** [test table bookings as admin and member](docs/TABLE_BOOKING_SETUP.md#next-action-admin-and-member-booking-test). The checklist starts with deployment prerequisites and explains both roles, expected results and how to record failures. Live owner testing remains pending.

**Hit an undefined `.find` error?** The checklist includes recovery for the reproduced older-club-data compatibility bug: update the backend/client code and reload; do not reset the database or re-bootstrap the club. The original failing action still needs owner confirmation.

**Website design decision, 4 December:** the Cork red-and-white strip is implemented at the bottom edge of each public-page footer, with "Cork, Ireland" by the club address. Irish tricolour positions stay unchanged. [Placement decision and verification](openspec/changes/launch-cork-club-platform/design.md#cork-flag-placement-decision-4-december-2026) and release status are tracked in OpenSpec tasks section 27. For membership tests using one Gmail inbox, see [plus-alias instructions](docs/MEMBERSHIP_WORKFLOW.md#testing-with-one-gmail-inbox).

**Continuing with another coding agent?** Start with [AGENTS.md](AGENTS.md), then [current implementation and pending work](openspec/changes/launch-cork-club-platform/implementation-status.md). These link the complete OpenSpec task list, code locations, verification commands and personal-laptop Supabase handover.

**Resuming on an old or new laptop?** Start with [START_HERE.md](docs/START_HERE.md), run `npm run setup:doctor`, and check the non-secret [deployment status](docs/DEPLOYMENT_STATUS.md). Both the [Leeside website](https://table-tennis-ireland.ttclubsie.workers.dev) and [national app](https://ttclubs-app.ttclubsie.workers.dev) now serve live-mode sign-in screens. Authenticated workflows, scheduled mail and backup acceptance still require owner confirmation. Production deployment scripts reject demo settings and rebuild fresh assets.

**Tests on a new laptop:** after `npm ci`, run `npm run verify:local`. It manages both browser previews and backend tests automatically; no cloud login or Docker is needed. See [test coverage and prerequisites](docs/TESTING.md).

**Adding players or memberships?** See [the membership workflow](docs/MEMBERSHIP_WORKFLOW.md) for account/player differences, adult and junior creation, manual periods, corrections and separate renewals. The 16 November correction requires backend and frontend updates before it changes the live service.

**Opening table bookings or pausing the club-wide feature?** See [TABLE_BOOKING_SETUP.md](docs/TABLE_BOOKING_SETUP.md). Management can enable bookings from the opening timetable or pause new requests; holiday/club closures still apply and existing bookings remain manageable. Backend/app deployment and owner acceptance are recorded separately from the website build.

**Launching from your personal laptop?** Follow [the complete launch runbook](docs/PERSONAL_LAPTOP_LAUNCH.md). It includes fresh CLI authentication, private environment preparation, CLI/HTTPS migration options, owner bootstrap, function deployment, separate website/app deployment and owner smoke tests. No further coding agent is needed for those steps. [Implemented screens and flows](docs/IMPLEMENTED_FLOWS.md) explain how to use the supplied workspace.

> Pilot decision: keep `apps/club-web` (Leeside), `apps/platform`, shared packages and Supabase in this repository for at least one year of live operation. Review separate website repositories after that period and three or more participating clubs. Generic website hosting and per-club app/backend copies remain outside the plan. Tournament result/reflection entry and private coaching aggregates now have implementation and local tests; hosted acceptance remains pending.

TT Clubs Ireland is a multi-club platform for table-tennis players, guardians, coaches, and club administrators. It launches with Leeside Table Tennis Club in Cork while keeping the product, identity model, and data boundaries ready for clubs throughout Ireland.

This repository contains two distinct products backed by one secure, club-scoped platform:

- **Club websites:** individually branded public websites and administration areas. Leeside is the first portfolio.
- **National platform app:** a neutral installable web app where one person can participate in several clubs with one account.

The repository supplies a shared operational workspace, authenticated API, private versioned club store, public feeds and scheduler/email source. Local defaults and browser tests use explicitly labelled synthetic data. Both hosted frontends were observed in live mode; current backend/app release and authenticated acceptance are recorded separately in DEPLOYMENT_STATUS.md. Approved scope and acceptance scenarios live in [`openspec/changes/launch-cork-club-platform`](openspec/changes/launch-cork-club-platform), with precise remaining refinements in its task ledger.

## Product model

```mermaid
flowchart TB
  Person[One platform identity] --> App[TT Clubs Ireland app]
  App --> MyClubs[My Clubs]
  MyClubs --> LCtx[Leeside context]
  MyClubs --> DCtx[Dublin club context]
  LCtx --> LMembership[Independent membership]
  LCtx --> LActivity[Attendance · matches · coaching]
  LCtx --> LSite[Leeside branded website]
  DCtx --> DMembership[Independent membership]
  DCtx --> DActivity[Attendance · matches · coaching]
  DCtx --> DSite[Dublin club branded website]
```

A club website is not a separate data silo. The website and app read and update the same canonical club records. Roles and membership are granted separately for each club. Being an admin or coach in Cork never grants access in Dublin.

```mermaid
flowchart LR
  LeesideDomain[Leeside club domain] --> ClubWeb[Leeside pilot website]
  AppDomain[National product domain] --> Platform[Platform PWA]
  ClubWeb --> API[Supabase Auth + API]
  Platform --> API
  API --> RLS[PostgreSQL + row-level security]
  RLS --> ClubA[(Leeside rows)]
  RLS --> ClubB[(Dublin rows)]
```

## Features and overall flows

The feature list below describes approved scope. The [implementation map](docs/TRACEABILITY.md) and [current status](openspec/changes/launch-cork-club-platform/implementation-status.md) distinguish supplied source/local checks from remaining refinements and hosted acceptance.

### Identity, roles, and multi-club participation

- One account across the club website and national app.
- Any valid email provider is accepted; Gmail is not required.
- Optional “Continue with Google” resolves to the same platform identity; it does not replace provider-independent email access.
- Email and mobile contacts are stored and verified independently, and both can attach to the same identity.
- The near-zero-cost pilot guarantees email/password or email-link authentication; optional phone OTP requires a configured SMS provider.
- Club-scoped player, guardian, coach, admin, and scanner-operator roles.
- “My Clubs” lists every club relationship and its independent membership state.
- Explicit context switching prevents data from different clubs being mixed.
- Junior profiles can be linked to one or more responsible adults.
- Juniors and offline members can have complete player profiles without personal login credentials.
- Adult-facing actions and sensitive messages for juniors go to the appropriate guardian.
- Seven-day management invitations require a matching verified email and explicit acceptance; permissions remain club-scoped and revocable.
- Private alternate contacts and a primary manual-follow-up preference do not change verified sign-in or automatic email delivery.

```mermaid
sequenceDiagram
  actor Player
  participant App as National app
  participant Auth as Shared identity
  participant Cork as Leeside context
  participant Dublin as Dublin context
  Player->>App: Sign in once
  App->>Auth: Verify identity
  Auth-->>App: Authorized club relationships
  Player->>App: Select Leeside
  App->>Cork: Load Cork-scoped data and permissions
  Player->>App: Switch to Dublin
  App->>Dublin: Load Dublin-scoped data and permissions
  Note over Cork,Dublin: Memberships, roles and history remain independent
```

### Club website portfolio

- Club-specific domain, branding, contacts, policies, timetable, membership details, news, media, and events.
- Public content available without a member account.
- The correct portfolio is resolved from a verified hostname.
- Authorized admins update the same content from the branded website or the app.
- Accessible responsive pages, keyboard operation, semantic structure, focus states, and reduced-motion support.
- Runtime availability switches retain data; membership applications are enforced server-side.
- A configured, explicitly confirmed ready app address switches Member sign-in/Join/booking links from the embedded website workspace to the app.

### Membership and manual payments

- Public join QR and memorable club join code.
- Adult self-application and guardian-led junior application.
- Pending application, optional trial, active, expired, and cancelled states.
- Configurable full, partial, pay-as-you-go, or other club-defined membership types.
- Admin-managed membership start/end dates and status.
- Manual recording of money received outside the platform; no card or bank credentials are stored.
- Payment state remains separate from membership validity and attendance.
- Optional non-formal email acknowledgement when an admin records or corrects a payment; the admin explicitly chooses whether to send it.
- Default expiry email at the end of the inclusive expiry day in Europe/Dublin to player/guardian and management; optional 10-day/3-day advance reminders start disabled.

```mermaid
stateDiagram-v2
  [*] --> Pending: Application submitted
  Pending --> Trial: Club enables trial
  Pending --> Active: Admin approves membership
  Trial --> Active: Admin confirms membership
  Active --> Expired: End date passes
  Expired --> Active: New membership period recorded
  Pending --> Cancelled
  Trial --> Cancelled
  Active --> Cancelled
```

### Sessions and bookings

Use **Open tables → Sign in to book a table**, then **Table bookings** in the shared workspace. In synthetic mode, select a player/parent with Preview role and book a free place: confirmation is instant. Two player places share a table; one booking may include a partner, and a player has one active place per session. Staff can move/cancel/release places and configure table uses. The waiting list offers released places for sixty minutes. Synthetic changes stay in this browser; live booking needs the deployed backend and owner acceptance in [the booking checklist](docs/TABLE_BOOKING_SETUP.md).

- Supplied live-service source: whole-session player-place requests from website/app, guardian-led children, instant confirmation, waiting-list offers, current-permission staff tools and revision/uniqueness guards and queued email/in-app notices. Hosted concurrency and delivery acceptance remain required. This replaces the earlier hourly whole-table model. See [booking requirements](openspec/changes/launch-cork-club-platform/specs/booking-management/spec.md).
- Recurring timetable definitions generate dated session occurrences.
- Leeside starts with five weekly sessions; admins can add one-off events and bounded programmes such as seven-day camps.
- Sessions can change or be cancelled without rewriting historical attendance.
- Authorized players or guardians can book eligible sessions and events.
- Capacity and membership rules are enforced by the backend.
- Admins manage bookings; attendance remains a separate record of physical presence.
- Public events share one canonical record across website pages, RSS/Atom, and iCalendar; consent-aware email invitations remain a separate channel.
- The pilot produces canonical links and share-ready copy for manual Facebook posting; automated Meta posting is optional future integration work.

### Attendance and the club scanner

- Phone users scan a rotating QR displayed at the venue, sign in, select self or a linked child, and explicitly confirm attendance. See [venue QR setup and limits](docs/VENUE_QR_CHECK_IN.md).
- Direct-app check-in is also available during a session, with explicit confirmation of physical presence. A guardian selects themselves or their linked child.
- Staff can record attendance manually. Children can use a responsible guardian's phone; personal child login/phone is not required.
- **Not attending** from home is separate and never counts as attendance. NFC cards, kiosks and offline hardware queues are parked.
- Expired or missing membership **does not discard attendance**. The visit is recorded, classified, and creates a deduplicated admin follow-up alert.
- Reports cover daily, weekly, monthly, custom range, utilization, membership segments, and staff-only top attendance.
- Configurable daily admin digest summarizes activity without putting sensitive member detail in email; it is disabled for the initial Leeside pilot to reduce noise.

```mermaid
flowchart TD
  Arrive[Player arrives] --> Method{Check-in method}
  Method -->|Venue QR or direct app| Auth[Verified sign-in]
  Auth --> Family[Select self or linked child]
  Family --> ConfirmPresence[Confirm physical presence during session]
  Method -->|Staff records arrival| Manual[Authorized manual check-in]
  ConfirmPresence --> Record[Record physical attendance]
  Manual --> Record
  Record --> Membership{Membership state}
  Membership -->|Active or trial| Confirm[Normal classification]
  Membership -->|Expired or missing| Alert[Keep attendance and alert admins]
```

### Local matches

- Players start singles or doubles during a session, with registered or guest participants.
- Optional table number and configurable best-of format.
- Game-by-game scoring uses win-by-two validation.
- Matches can be paused, resumed, submitted, or retained as incomplete.
- The opposing side receives an in-app review notification and can approve or request an edit.
- Unchallenged results auto-approve after five days; a modification request pauses the deadline.
- Coaches can intervene, correct, approve, or resolve disputes with an audit trail.
- Incomplete and retired matches stay in history but do not affect statistics.
- No persistent internal skill rating is calculated in the first release.

```mermaid
stateDiagram-v2
  [*] --> InProgress
  InProgress --> AwaitingReview: Submit result
  InProgress --> Incomplete: Abandon or retire
  AwaitingReview --> Confirmed: Opponent approves
  AwaitingReview --> ChangesRequested: Opponent disputes
  ChangesRequested --> AwaitingReview: Correct and resubmit
  AwaitingReview --> AutoApproved: Five days, no response
  InProgress --> Confirmed: Coach resolution
  AwaitingReview --> Confirmed: Coach resolution
  ChangesRequested --> Confirmed: Coach resolution
```

### Club tournaments

- Coaches/admins create dated round-robin leagues or single-elimination tournaments.
- The mobile-first ad hoc flow can seed a tournament from players checked in that day.
- Singles, doubles, registered players, and guests are supported.
- Configurable match format, points, tie-breaks, seeding, and optional table assignments.
- Fixtures, standings, and brackets use confirmed results only.
- A coach/admin can nominate a player to operate one tournament when staff are absent.
- Delegation is revocable and tournament-only; it never grants membership, payment, role, or dispute authority.
- The organizer can select and check in participants, including someone not previously checked in.

### Player development

- Private coach working notes are separate from player-visible summaries.
- A coach deliberately publishes strengths, improvement areas, and future goals.
- Adult players see their published summaries; guardians see those of linked juniors.
- Private notes are excluded from player/guardian views and ordinary exports.
- Conclusions remain human-authored; automated coaching advice is outside the first release.

### Club administration and communications

- The same authorized management tools are available from a club website or app club context.
- Admins manage members, membership, payments, content, sessions, bookings, attendance, matches, tournaments, communications, and settings.
- Shared work supports claiming, assignment, comments, reassignment, and resolution.
- Each administrator has an individual account; there is no shared admin password.
- Append-only audit records cover sensitive or member-affecting changes.
- Notification outbox supports retry, delivery status, and logical duplicate prevention.
- Personal-data export/correction and retention workflows are launch requirements.

## Repository structure

```text
apps/
  club-web/       Reusable domain-mapped club website; Leeside first
  platform/       Neutral installable national PWA
packages/
  domain/         Shared types, permissions, context helpers and tests
  ui/             Accessible shared UI primitives, not shared club branding
supabase/
  migrations/     Versioned PostgreSQL schema and RLS foundation
  tests/          Database authorization tests
docs/
  ACTION_ITEMS.md External accounts, decisions, and launch checklist
  DECISIONS_AND_OPEN_ITEMS.md Closed decisions, recommended defaults, and owner questions
  LEESIDE_CONTENT_INVENTORY.md Public Wix facts and migration constraints
  TRACEABILITY.md Code-to-OpenSpec capability map
openspec/
  changes/launch-cork-club-platform/  Proposal, design, specs, and tasks
```

One repository is intentional. The applications deploy independently but share domain contracts and backend services. A new club adds configuration, a verified domain, branding, and administrators—not a source-code fork.

## Technology

- TypeScript, React, and Vite for both frontends.
- Progressive Web App foundation for Android, iPhone, tablets, and desktop.
- PostgreSQL, authentication, storage, row-level security, scheduled work, and server functions through Supabase.
- Cloudflare Workers Static Assets for frontend hosting.
- Resend for automated transactional email after a sending domain is verified; a monitored Gmail/club mailbox may receive replies but is not the automated SMTP sender.
- Expo/React Native is the native path only if the PWA pilot demonstrates a need.

## Run locally

For account creation and hosting connections, start with [Your account setup checklist](docs/ACCOUNT_SETUP_README.md).

Prerequisites: Node.js 22 and npm 11 or newer (see `.nvmrc`).

```bash
npm install
npm run dev:club       # http://localhost:4173
npm run dev:platform   # http://localhost:4174
```

Run the full quality gate:

```bash
npm run check
```

For a local database, install Docker and the [Supabase CLI](https://supabase.com/docs/guides/local-development), then run:

```bash
npx supabase start
npx supabase db reset
```

Copy `.env.example` to each app as `.env.local` only when connecting a Supabase project. Never commit service-role keys or live personal data.

## Current implementation status

Implemented and locally testable:

- Shared player/guardian/management workspace in both frontends, with explicit synthetic/live modes.
- Account forms, scoped role grants, editable membership types, manual periods/payments/trials and optional acknowledgements.
- Sessions/camps, table/hall management, full-session player-place confirmation/waiting offers and independent attendance/reports.
- Singles/doubles/guest scoring, league/knockout events, review/disputes, private reflections and coach goals/sign-off.
- Content publishing/public feeds, shared work, audit, privacy requests and approved retention source.
- Authenticated Edge Functions, private per-club revision store, SQL CAS/uniqueness guards and scheduled notification/email source.
- CI/local domain, HTTP-handler and database tests; reproducible personal-laptop setup helpers.

Remaining: hosted migrations/deployments, provider configuration, cross-device/live security acceptance, email delivery, backups/restore, policies and content migration. Advanced source refinements remain explicitly tracked; native store binaries and hardware attendance are deferred. See [implemented flows](docs/IMPLEMENTED_FLOWS.md), [OpenSpec status](openspec/changes/launch-cork-club-platform/implementation-status.md) and [tasks](openspec/changes/launch-cork-club-platform/tasks.md).

**Personal-laptop handover:** office Supabase connections remain paused. Follow [one complete launch guide](docs/PERSONAL_LAPTOP_LAUNCH.md) after pulling main. It includes fresh Cloudflare/Supabase CLI authentication and the HTTPS SQL-Editor migration fallback. No hosted setup or live email test was performed during implementation.

## Security and data handling

This product will contain junior, membership, attendance, match, payment-metadata, and coaching data. Do not import real members during development. Use synthetic identities until privacy notices, safeguarding rules, retention, administrator ownership, recovery procedures, and row-level-security tests are approved. Manual payment records must never contain personal bank credentials.

## Licence

See [LICENSE](LICENSE).
