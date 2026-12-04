# Membership and management workflows

Source implementation, 4 December 2026. Both frontends share these screens and the same command service. Local synthetic tests are separate from hosted acceptance; check [deployment status](DEPLOYMENT_STATUS.md) before inviting real people.

## Member journey

1. Use **Member sign-in** on the website, or open the app. Register/verify an individual account. A sign-in account is not a paid membership.
   On a phone, **Join the club** is in the menu beside Member sign-in; both stay reachable at narrow widths.
2. A new account applies once from **Overview**. A booking deep link offers **Open club application** rather than repeating the form across tabs.
3. Overview confirms the application and explains that management assigns membership dates manually. An adult can add their child, register an eligible trial, edit their own profile and maintain family contact preferences here.
4. Membership managers use **People & memberships → Player records** to review/edit the person, **Membership types** to maintain products, **Membership periods** to create/correct/renew periods, and **Payments & trials** for additional receipts/extensions. Renewal keeps prior history. The period list can be searched by player, type or dates. Lists and editors are separate; switching membership areas preserves unsaved drafts within that workspace tab.
5. Members see their family's periods on Overview and use **Table bookings** for published practice sessions. The public **Open tables** section explains practice and links to this view.

The club must publish its privacy contact and policy before adult applications or invitation acceptance; junior registration additionally requires safeguarding information. An application does not promise a place or turn unpaid membership into a paid period.

## Feature controls

An owner/access manager opens **Management → Club feature availability**. Switches cover news, public calendar, event archive, member Sessions & hall, membership applications and the Google button. They default on for older stores. Data is retained when off; staff administration remains available. Pausing applications rejects adult, child and trial self-registration on the server. Staff can still create/manage agreed player records and invited management can accept their invitation. Existing members remain unchanged.

The separate **Table booking availability** control retains the booking tab/history while blocking new reservations. Disabling the member Sessions & hall view does not close the venue or disable booking. Public feature switches affect this website, its public projection and supported feeds; they are not a way to make formerly published files private. A subscriber's calendar app may retain previously downloaded entries. Public pages poll about once a minute; authenticated workspace data refreshes about every fifteen seconds. Google visibility does not configure or revoke a Google/Supabase OAuth provider, and email/password remains available.

## Move website members to the updated app

The safe initial setting keeps the embedded website workspace. No additional frontend build variable is needed.

1. Update and test backend and app using the release steps below.
2. In **Management → Member app links**, keep the current HTTPS address `https://ttclubs-app.ttclubsie.workers.dev` (or later the approved app origin). Only a plain HTTPS origin is accepted.
3. Check **I have updated and tested the app and backend; send website members to the app**, then save.
4. After the public refresh, the website replaces its embedded workspace with **Members & bookings** links. Header Member sign-in, Join, and Open tables carry Leeside's club and the appropriate view in the same tab. New users land on the single application entry in Overview; booking links retain the booking destination through Auth.
5. To roll back, open Management in the app, uncheck readiness and save. On the next website refresh the embedded workspace returns. Do not select readiness while the app still serves an older release.

## Invite a management colleague

1. An access manager opens **Management → Invite a management team member**. Enter the adult's email and only the needed permissions. Invitations expire after seven days; the club can issue at most twenty per rolling day.
2. Saving queues an email using the existing delivery provider. It does not create an account, paid membership or immediate role grant. If email is not configured, copy the **Open invitation** link and share it yourself. The agent does not send messages on your behalf.
3. The recipient opens the link, signs in/registers with that exact email, verifies it, then explicitly accepts adult responsibilities and the published policy. If necessary, choose Overview to see the acceptance form. The link alone authorizes nothing, and forwarding it to a different email does not work.
4. Acceptance creates a club profile if needed and assigns exactly the invited permissions, replacing any existing grants. The issuer must still have access-management permission. A junior, departed profile or the immutable owner cannot accept this role change.
5. Revoke a pending invitation from Management. Expired/revoked/used invitations cannot be accepted, and queued outreach is suppressed when no longer eligible. After acceptance, use **Grant or revoke management permissions** to change/revoke access; the next server request uses the current permissions.

For privacy, only access managers see invitation addresses/history. Membership-only permission does not include inviting or granting roles. Each colleague uses their own account; never share Gmail login credentials.

## Contact preferences

From Overview, open **Contact preferences for …** for yourself or a linked child. Staff can select **Edit person** in Player records to access the same editor. Store up to five labelled alternate email/mobile contacts, remove them, and choose a preferred contact for manual follow-up. International mobile numbers include `+` and country code.

Alternates remain unverified. Selecting one does not change sign-in or redirect automatic email: pilot mail still goes to the verified account or eligible guardian. Staff cannot verify an alternate merely by typing it. Other players cannot read these details; removed guardian access takes effect on subsequent requests. Verification/delivery to an alternate address would need a separate future verification flow. Include invitation and contact history in the existing club privacy/retention review (OpenSpec 10.5/10.9).

Linking an offline player to a verified account preserves both profiles' alternate contacts. Staff must resolve conflicting identifiers or a combined list above five before linking; the operation fails without dropping records. A valid target preference is retained, and removing a preferred profile mobile selects an available manual-contact method. Neither operation changes verified sign-in or automatic email routing.

## Minimal personal-laptop release and acceptance

Follow [START_HERE.md](START_HERE.md) and [PERSONAL_LAPTOP_LAUNCH.md](PERSONAL_LAPTOP_LAUNCH.md) for fresh CLI login and preservation of existing secrets. Do not recreate projects, bootstrap the owner again, or replace job tokens.

```bash
git switch main
git pull --ff-only origin main
npm ci
npm run setup:doctor
npm run deploy:backend
npm run deploy:platform
```

Deploy the current backend before saving alternate contacts or invitations. Keep that backend release (or a corrected newer one) when reverting frontend presentation: older API projections do not redact these new private fields. The readiness rollback above only changes website navigation.

These optional JSON-store additions need **no new SQL migration**. Any previously pending booking-v2 migration remains separate: review/apply it using the launch guide before real booking tests. Cloudflare Git builds normally update the website; verify their result and use `npm run deploy:club` only if needed. No extra paid service is introduced.

With separate browsers/accounts, test one adult application, guardian/junior, membership renewal, expiry settings, booking, invite acceptance/revocation, alternate-contact privacy and each public switch. Use your own plus-alias inbox for synthetic test accounts, retain explicit email verification, and confirm actual email delivery only after the existing sender/jobs setup is accepted. Keep app readiness unchecked until these checks pass. Record the date, release versions and outcomes in DEPLOYMENT_STATUS.md. Source checks alone do not prove live synchronization or email.
