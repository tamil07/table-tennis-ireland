# Production readiness review — 31 December 2026

Update: [approved public-data cleanup](PUBLIC_TIMETABLE_MEMBERSHIP_AND_POLICIES.md) supplies the timetable/subscription/catalogue/year and blank-policy fixes, with local verification. OpenSpec 34 tracks release evidence and owner acceptance. Earlier audit entries below are historical where superseded; the waiting-offer duration issue and other launch gates remain open.

**Latest source audit:** [hard-coded values and launch findings](HARDCODED_VALUES_AND_GO_LIVE_REVIEW.md), OpenSpec 33, identifies blank-policy defaults satisfying configuration checks, divergent public timetable/subscription sources, a 30/60-minute offer mismatch and date-dependent failing CI. These findings are not fixed by the earlier release below. Resolve/review them before deploying the current backend for real-member use; historical green CI is not current acceptance.

Reviewed after fast-forwarding 38 owner commits to `011823b`. The earlier December handover is historical; source completion and hosted acceptance remain separate. No hosted database/account/DNS change is part of this review.

## Code corrections supplied in this review

- Self-service record claims now require the issuer's current membership permission and the unchanged invited record address. Owner/privileged records require assisted linking. The server independently checks that the source has no Auth account at invitation and acceptance; lookup errors fail closed, including legacy phone-only accounts.
- Claims move explicit operational references, preserving historical audit actors and free-text content, rather than recursively replacing matching strings throughout the whole club state.
- The workspace tags private snapshots by account and club and ignores delayed writes/refreshes/QR results from a previous context. Old requests cannot replace a different account's view or success/error state. Backend authorization is still enforced on every request.
- Regression coverage includes revoked issuers, corrected email, privileged profiles, historical attribution, actual handler Auth lookups/retry, and a delayed synthetic staff response across an account switch. Updated membership browser expectations retain the newer default payment date and required payment-recipient/details field while explicitly verifying unpaid records can clear the date.
- Accessibility fixes give imported external contact links sufficient touch-target spacing and use readable membership-status text contrast. Open-seat labels remove inherited pill padding/borders so Walk-in remains readable in the narrower app workspace; existing both-client 1440/390/320px overflow checks cover it.

Exact test/build/push outcomes belong in DEPLOYMENT_STATUS.md and OpenSpec section 31. These fixes need the updated backend and both clients; no new SQL migration or repeat owner bootstrap is introduced.

## Remaining production gates

| Work | What remains | Who completes it |
| --- | --- | --- |
| Current backend and app release | Deploy latest functions and separate app; confirm versions and owner-only authenticated tests | Owner on permitted personal connection, using PERSONAL_LAPTOP_LAUNCH.md |
| Database | Review previously pending booking-v2 guard and migration history; apply only outstanding reviewed migrations | Owner; no reset/new project |
| Email/jobs | Confirm sender-domain verification, Auth SMTP, application mail, cron and actual expiry/booking/management-invitation delivery | Owner account configuration and acceptance |
| Record invitations | Current UI creates a claim link but the domain command does not queue an email; UI wording is corrected to avoid claiming delivery. Management shares the protected link manually for this release | Membership team; automated claim outreach remains a separate source refinement |
| Real member/junior data | Approve privacy/safeguarding contacts, guardian process, retention classes and escalation responsibility | Club management |
| Recovery | Configure private database AND file backups, expiry/off-site storage and a restore rehearsal outside production | Owner; supplied encryption helper alone is not recovery acceptance |
| Domains/mail | Confirm main address, access and mail destination; execute and test DOMAIN_CUTOVER_CHECKLIST.md | Club management/account administrator |
| Cross-device/device acceptance | Real sign-in, membership renewal, concurrent booking, cancellation/waiting offers, QR attendance, role revocation, reports and private coaching access on iPhone/Android | Owner/club; local mocks do not establish this |
| Capacity/monitoring | Measure JSON aggregate size, egress, audit growth and concurrent write conflicts at expected pilot load; establish usage/error monitoring and support contact | Developer/owner before wider rollout |
| Public content | Reconcile source-backed Wix archive/media/policies and verify current prices/times/contact details with management | Club/source review; do not invent missing material |

The outstanding checklist also contains maintenance/refactor work (lint/format enforcement, shared layouts, portal split) and later features (media upload, native stores, NFC). These are not equivalent to missing basic membership/booking screens, and the pilot does not require buying another domain, forking the app or adding payments. Genuine pay-per-visit entitlement still needs agreed rules before being claimed as implemented.

Several old checklist rows for recurrence editing, alternate contacts and manager invitations are superseded by later implementation sections. Use the latest capability requirements and dated release evidence, not unchecked historical wording alone.

## Immediate sequence

1. Club confirms the access/email/changeover items in DOMAIN_CUTOVER_CHECKLIST.md.
2. Owner updates backend and app and completes the synthetic-account acceptance checklist before inviting real members.
3. Configure and test mail/jobs and recovery/policy gates.
4. Attach the agreed custom domain, test redirects/email/Auth and update canonical URLs. Keep existing working addresses during acceptance.

Start with START_HERE.md and preserve existing secrets and owners. There is no need for a paid coding agent on the personal laptop to execute the supplied deployment guide.
