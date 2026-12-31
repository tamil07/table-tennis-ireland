# Club shop: setup, operation and release

Decision: 31 December 2026. OpenSpec capability `club-shop`, tasks 35. This is a club-operated order register with external payment arrangements. It adds no payment gateway, marketplace sellers or membership charge. Members and nonmembers can order with their own verified adult account; adults order for children. An order never approves club membership.

## Enable and prepare

1. An existing owner/access manager signs in and opens **Management → Club features → Club shop**. The switch is **off by default**, including older saved clubs. Grant the separate `shop` permission to each trusted individual seller through existing management access controls. Revocation is enforced on the next server request.
2. Sellers open **Orders** while disabled, or **Club shop** when enabled. Configure seller name, email, phone, postal address, collection instructions, order-acceptance terms, cancellation/returns information and external payment instructions. No real terms, bank instructions, prices or stock are supplied as defaults. Review these details before enabling/publicising the shop.
3. Upload product-only photos. The browser accepts JPEG/PNG/WebP under 10 MB, resizes and re-encodes to baseline JPEG at most 1600 px per side / 512,000 bytes. The server independently checks size, MIME, JPEG structure/dimensions and strips EXIF/comments; it refuses disguised files and unexpected later metadata. This is bounded raster validation, not an antivirus or complete image-codec service.
4. Create an apparel/equipment draft. Apparel requires composition/material, and its variants require size and colour. Set optional name/number printing and any per-item charge. Attach up to four registered photos. Create each variant with its own price, physical quantity and active state, then publish. Physical quantity includes stock reserved for accepted orders. Stock cannot be lowered below reservations.
5. Review the catalogue and seller terms before enabling the switch. Enablement alone publishes no invented products; only explicitly published products/active variants appear. The pilot supports up to 200 products, 100 variants/product and 400 photos/club. The upload gallery shows the latest twelve; the attachment selector retains all registered photos.

When **off**, the website has no shop menu, teaser or catalogue; `/shop` gives a generic unavailable page and public catalogue/photo endpoints refuse access. New requests and new staff acceptances are refused by the backend, including stale clients. Existing buyers retain their own **Orders** history and cancellation/refund follow-up; authorised staff retain records/fulfilment and can prepare drafts. Previously downloaded public photos cannot be retracted. The private bucket must never be changed to public.

## Buyer and seller flow

```mermaid
flowchart TD
  A[Enabled public catalogue on website] --> B[Sign in or create verified adult account]
  B --> C[App or embedded workspace: club and shop selected]
  C --> D[Review variant, quantity, optional printing, total and terms]
  D --> E[Request received: no payment or stock confirmation]
  E --> F{Staff accepts and stock is available?}
  F -->|Yes| G[Reserve stock and share external payment arrangements]
  F -->|No| H[Decline or review availability]
  G --> I[Staff records externally received money]
  I --> J[Paid or zero-price order: mark ready]
  J --> K[Record collection and consume stock once]
  G --> L[Unpaid deadline: expire and release reservation]
  K --> M[Return/cancellation request: staff review]
  M --> N[Record any external refund and inspected stock return separately]
```

Visitors follow **Shop → Sign in or create an account**; club/view survive sign-in. If app redirection is not explicitly ready, the website uses its embedded workspace. Joining the club is not a prerequisite. Account email is derived from verified Auth, not a buyer-entered redirect address. No marketing subscription or guardian relationship is created by ordering.

An order contains immutable item/variant/material/price/printing/terms snapshots. Number `007` stays `007`. Buyers review exact text; staff do not start printing automatically. Each personalised line applies the same printing to its full quantity; use separate lines for different names. Requests allow one to ten lines, at most twenty items per line and five open orders/account. Combined quantities for the same variant must fit availability. The club reviews legal/retention and aggregate-size/load limits before broader rollout.

Requests do not hold inventory. Staff acceptance reserves stock atomically with the shared revision/CAS store; only one competing last-stock acceptance can commit. Retries reuse their request identifier. The default unpaid reservation is 72 hours, configurable from 1–720 hours. Completely unpaid positive-price accepted orders expire; partial payments, ready orders and free orders require staff follow-up rather than silently releasing paid goods. Refresh/save/scheduled jobs reconcile expiry; public available-stock reads also exclude elapsed unpaid reservations without writing on read. Late payments do not restore stock; staff recheck availability before accepting again or resolve/refund externally.

## Prices and manual payment records

Sellers edit **Current selling price (€)** on the variant. The website/app refresh current prices; an open cart retains its quoted amount until **Refresh prices for review**. A stale price or printing charge is refused on submission, even if reduced. Previously submitted orders retain their earlier total. A new accepted order uses the original request snapshot, not an unannounced replacement price. The history records changes; this release shows current prices only, without “was/now” or percentage-sale claims.

Record amount, Ireland-local received date, payment method and unique external reference. Payments/refunds are separate append-only entries with recorder/time; corrections reverse an entry without deleting it. A fully reversed reference can be re-recorded with the corrected amount; two active entries cannot share that method/reference. Partial payments are supported. The portal never transfers or refunds money. A screenshot or buyer claim does not establish payment. Financial state and request/fulfilment state remain distinct. A free order can proceed without inventing a receipt.

Paid cancellations and returns require staff resolution. Refunds do not restock goods; inspected quantities are returned explicitly, bounded by the quantity supplied. Reversal/refund of a payment can make an order outstanding again and blocks fulfilment until resolved. Shared shop work reopens for return/refund follow-up. Buyers can download their private JSON order/terms/ledger record; it is an informal record, not a VAT invoice.

Transactional notices use the existing bounded outbox, lease, retry/idempotency and daily provider budget. Buyers need a current matching verified Auth email, including outside customers. Staff notices recheck current shop permission. Account-change mismatches suppress delivery; they do not send private order details to an alternative address. Email configuration/delivery still needs the existing provider setup and live acceptance. In-app records and downloadable confirmation remain available when mail is unconfigured.

## Owner release: personal connection only

The office database pause remains. No hosted migration, storage bucket, account setting or backend deployment is performed by these source/local tests.

1. Pull `main` and follow [START_HERE](START_HERE.md), `npm run setup:doctor` and the existing [personal-laptop launch guide](PERSONAL_LAPTOP_LAUNCH.md). Preserve secrets, owners and current private files; do not re-bootstrap or create another project.
2. Review migration history/dry-run and **202612310001_club_shop.sql** using that guide's review-before-apply sequence. It extends the existing private customer directory trigger to include order buyers without granting membership and creates **private `club-shop-media`** with the stated size/type limits. Plain PostgreSQL CI has no Storage schema and deliberately skips bucket creation there. The migration refuses an already-public bucket; review it instead of weakening the guard. Use the existing HTTP/SQL-Editor fallback if required.
3. Apply only reviewed pending migrations from the permitted connection. Deploy all three functions together with `npm run deploy:backend`, then the separate app with `npm run deploy:platform`. The website has its independent Git-connected build; check the actual build/assets. The shop JSON additions do not need a fresh project/owner/secret. The media/directory migration is new and must not be confused with the earlier migration-free public-calendar update.
4. Preserve the current backend privacy projections when rolling back website/app presentation. Once shop data exists, a pre-shop `club-api` may return the unknown shop blob without buyer redaction; disabling the flag does not make that older backend safe. Roll back UI only, or ship a reviewed backend fix retaining shop privacy.
5. Before enabling for real orders, management reviews seller/acceptance/collection/returns terms, stock, price/printing charges, contact details, privacy and retention. Shop orders/audit/payment snapshots are not automatically deleted by the older membership retention job. Establish a shop-specific retention/export/deletion procedure before collecting real customer data; do not assume the membership schedule covers them. Back up private storage as well as database state and test recovery.
6. Test with your own verified adult/alias accounts: outsider registration without membership, photo upload/published access, an order on website visible in app, seller acceptance/payment/readiness/collection, price reduction with preserved old order, stale quote, concurrent last-stock acceptance, unpaid expiry/job, partial payment, cancellation/refund/return, revocation, other-buyer privacy and flag-off catalogue/photo suppression/history. Verify actual email receipt, budget and exact source versions. Record nonsecret outcomes in [DEPLOYMENT_STATUS](DEPLOYMENT_STATUS.md).

Photos live outside the JSON record and use existing Supabase Storage; the gated public function streams them with `no-store` so switch-off takes effect on subsequent requests. This uses function/storage egress; “free” is bounded by the existing provider quota and actual traffic. Monitor storage, egress, function time and aggregate size before increasing products/clubs. Failed uncommitted uploads are removed only after a successful reread proves they were not registered. If outcome/storage cleanup is unknown, preserve the object and reconcile against media references; no automatic deletion of committed images. Unattached older photos are private, retained within the cap and need managed cleanup/retention rather than a destructive bulk delete.

## Method and evidence

Specs preceded implementation. Tests first failed for the missing shop module, then for duplicate personalised-variant stock, free orders, current-role/projection boundaries, malformed saved data and crafted JPEG metadata. Actual-handler tests exposed ambiguous-commit image deletion; post-implementation review added return-work and Dublin-date regressions. Local browser workflows exercise the same seller/buyer screens on both clients with synthetic accounts, canvas-generated photos and intercepted/fake services. Source checks are not hosted acceptance. Final source 708274f passed all four [Quality jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/53033105643): 269 unit cases, twenty setup/helper cases, eleven backend cases, both complete clients/public browser and actual isolated SQL. Cloudflare website publication and anonymous calendar/off-shop checks pass; exact provider/assets and still-open owner gates are recorded in OpenSpec 35/status files.

The manual-payment lifecycle follows the established pending → externally paid → fulfilled pattern described by [Shopify's manual-payment documentation](https://help.shopify.com/en/manual/payments/manual-payments); Shopify is not a dependency. Management should review [CCPC online-selling rights](https://www.ccpc.ie/consumer-advice/consumer-rights/buying-goods/buying-online/) and [seller obligations](https://www.ccpc.ie/information-for-businesses/selling-goods-and-services/selling-products) when drafting terms: online cancellation rights can apply, genuinely personalised goods have specific exceptions, and faulty-goods rights must remain. Club branding alone is not a blanket no-returns rule. See [CCPC price-reduction guidance](https://www.ccpc.ie/information-for-businesses/selling-goods-and-services/pricing-and-price-reductions/price-reductions) before adding promotional comparisons; this release avoids such claims. Photo limits and private buyer scopes reflect [DPC data-minimisation guidance](https://www.dataprotection.ie/sites/default/files/uploads/2019-11/Guidance%20on%20the%20Principles%20of%20Data%20Protection_Oct19.pdf). These design safeguards do not establish that the club's final terms are legally approved.
