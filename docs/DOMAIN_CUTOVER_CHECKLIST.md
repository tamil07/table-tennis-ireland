# Leeside domain changeover: management checklist

For a short message to open on a phone and forward to management, use [Five questions for Leeside management](QUESTIONS_FOR_LEESIDE_MANAGEMENT.md). The detailed checklist below remains the technical handover; management answers and account changes are still pending.

Recorded 31 December 2026. Domains and renewal dates below were supplied by the owner; account ownership, billing and renewal dates require management confirmation. No DNS, mailbox, nameserver or hosted account setting has been changed.

## Message to send to club management

We can connect the new Leeside website to the domains the club already owns. Please provide or confirm:

1. **Permission and main address:** permission to change website/DNS settings for `leesidetabletennis.ie` and `leesidetabletennis.com`. My recommendation is `.ie` as the main website, with `.com` and both `www` addresses redirecting to it. Please confirm which address you prefer.
2. **Individual account access:** invite me to manage the domains/DNS where supported, or nominate the person who will make the changes with me. We need the registrar account controlling nameservers for each domain and the existing DNS/hosting panel. Please do not send passwords, recovery codes or API tokens in the group chat or repository.
3. **Existing DNS export:** obtain a full DNS zone export or record list for both domains, including mail, SPF, DKIM, DMARC, verification and any other services/subdomains. Include existing DNSSEC/DS settings and any CAA records. Cloudflare's automatic scan alone is insufficient.
4. **Email confirmation:** confirm `info@leesidetabletennis.com` is working, who administers its cPanel account, and whether any other mailboxes, aliases, forwards, mailing lists or `.ie` email addresses must continue working. Confirm whether the forward should go to `leesidettie@gmail.com`, another mailbox or several approved recipients.
5. **Replying to email:** confirm whether we only need to receive forwarded messages, or must also reply as `info@leesidetabletennis.com`. Forwarding alone does not configure sending as that address. Confirm whether a copy should remain in the existing mailbox.
6. **Old site and rollback:** keep Wix/old hosting available during the changeover; identify who has Wix and existing hosting access. Agree a changeover time and nominate someone to test the website, inbound mail and replies afterwards.
7. **Renewals and responsibility:** confirm the billing/legal account holder, renewal arrangements and named contacts for domains, DNS and mail. The supplied dates are domain hosting **30 April 2027**, and SSL/cPanel/email **15 August 2027**; verify the exact product and dates for each domain. Keep services needed for email active.

Domain transfer to another registrar, a new domain purchase and sharing a common management login are unnecessary for this changeover.

## Proposed destinations — pending management agreement

| Address | Proposed destination |
| --- | --- |
| `https://leesidetabletennis.ie` | Existing Cloudflare website Worker `table-tennis-ireland` |
| `https://www.leesidetabletennis.ie` | Redirect to the main `.ie` address |
| `.com` and `www.leesidetabletennis.com` | Redirect to the main `.ie` address, retaining path/query |
| `info@leesidetabletennis.com` | Existing mail service, with an optional approved forward |
| National member app | Retain its current separate Worker/address until its update and sign-in acceptance pass |

The main address and forward recipient are recommendations, not confirmed decisions. An optional later app subdomain would point to the existing shared app Worker; it does not require another app codebase.

## Public DNS observed on 31 December 2026

These observations are public DNS, not proof of registrar ownership or a complete zone export. Recheck before any change.

| Domain | Nameservers | Mail delivery | Website A / mail A |
| --- | --- | --- | --- |
| `leesidetabletennis.com` | `ns1.maxer.com`, `ns2.maxer.com`, `ns3.maxer.com` | MX priority 0 → `mail.leesidetabletennis.com` | Both observed as `185.224.198.21` |
| `leesidetabletennis.ie` | `ns1.webhostingireland.ie`, `ns2.webhostingireland.ie`, `ns3.webhostingireland.ie`, `ns4.webhostingireland.eu` | MX priority 0 → `mail.leesidetabletennis.ie` | Both observed as `185.43.232.251` |

The `.com` SPF record observed was `v=spf1 +a +mx +ip4:185.224.198.21 ~all`. No apex SPF TXT record was returned for `.ie`; this does not establish its sending setup. The different nameserver delegations mean we must confirm access for each domain rather than assume both are administered in one panel.

## Changeover steps for the account administrator

1. Export existing DNS and record current website routing, mail settings and nameservers for rollback. Confirm DNSSEC/DS migration steps with the provider before changing nameservers.
2. Add **each** root domain to the existing Cloudflare account. Review/import the full zone. Preserve MX, mail-host A records and provider-supplied SPF/DKIM/DMARC and other service records. Mail-related hosts must remain **DNS only**, pointing to the mail provider, not the website Worker. Ask the mail provider to confirm authentication records after website A records change; do not invent values or add a second SPF record at the same name.
3. At the registrar controlling each domain, use the exact pair of nameservers Cloudflare assigns to that domain. Keep domain registration and required mail hosting active with their current providers.
4. Once the primary zone is active, open Cloudflare **Workers & Pages → table-tennis-ireland → Settings → Domains & Routes → Add → Custom Domain**, and add the agreed primary hostname. Resolve only conflicting website records, preserving mail. Cloudflare provisions the website DNS record and certificate. Record the domain binding in deployment configuration or explicitly reconcile it before subsequent CLI deployments.
5. Configure HTTPS redirects for the other three hostnames, preserving paths/query strings. Their DNS records must be proxied and their certificates ready for redirects to work. Use Cloudflare's documented redirect setup; a DNS CNAME alone is not an HTTP redirect.
6. If the website still hosts sign-in, add its exact new origin to backend `APP_ORIGINS` and its return URLs to Supabase Auth URL Configuration. Keep existing working addresses during acceptance. Update canonical/social/structured-data URLs and public/feed links in the code only after the main address is agreed; they currently reference the workers.dev address. Repeat password recovery, verified signup, Google if enabled, and booking tests on the new origin before inviting members.
7. In Maxer/cPanel, use **Email → Forwarders → Add Forwarder**: address `info`, domain `leesidetabletennis.com`, approved destination (suggested `leesidettie@gmail.com`). Check existing mailbox copy/quota behavior and test receiving and replying from an unrelated email account. Keep the existing mail provider unless management separately approves moving mail hosting; do not enable a competing root-domain mail-routing service during this website changeover.
8. Test root/www/both suffixes, HTTPS, old deep links, mobile navigation, email receipt/replies and authentication. Record outcomes in DEPLOYMENT_STATUS.md. Keep the old site available until accepted. If a change fails, use the saved routing/DNS records and provider support to roll back; DNS changes may take time to reach all resolvers.

The paid SSL certificate and mail/cPanel subscription may still serve mail or other hosted services. Cloudflare manages the new Worker website certificate; management should confirm existing product usage before cancelling anything.

## Sources

- [Cloudflare: onboarding an existing domain](https://developers.cloudflare.com/fundamentals/manage-domains/add-site/)
- [Cloudflare: Worker custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
- [cPanel: adding an email forwarder](https://support.cpanel.net/hc/en-us/articles/12823833410455-How-to-add-an-email-forwarder-in-cPanel)
- Maxer identifies nameserver management in its [domain management information](https://www.maxer.com/domains). Its cPanel help page was blocked to this environment; exact account-panel labels were not independently verified.
