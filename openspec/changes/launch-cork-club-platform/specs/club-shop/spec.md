## ADDED Requirements

### Requirement: Optional club-operated shop
The shop SHALL be operated only by the club's currently authorised management sellers, with the club identified as seller. It SHALL be disabled by default, including historical records without a shop flag. Current access managers SHALL control the club-scoped switch through an audited command. Disabled shops SHALL have no public menu/teaser/catalogue/product detail or new-order access; the server SHALL enforce the switch on direct requests and stale clients. Staff MAY prepare drafts while disabled. Existing buyers SHALL retain private order history, cancellation/refund follow-up and seller contact information; staff SHALL retain authorised fulfilment/history access. Disabling SHALL NOT delete orders, refund money or alter membership.

#### Scenario: An existing club has no shop setting
- **WHEN** its website/app or public API is opened
- **THEN** no shop is advertised and new orders/catalogue requests are refused

#### Scenario: Shop is disabled during checkout
- **WHEN** a buyer submits an order using an older open catalogue
- **THEN** the server refuses the new order and does not reserve stock

#### Scenario: Shop disabled after payment
- **WHEN** the buyer opens their own prior order
- **THEN** their history and follow-up remain available without exposing a current public catalogue

### Requirement: Catalogue, variants and product images
Authorised sellers SHALL create draft/published/retired apparel and table-tennis equipment products with descriptions, material details and size/colour variants where applicable. Each variant SHALL have its own identifier, unit price in EUR cents, active state and physical stock quantity. No real products/prices/stock SHALL be invented as defaults. Product photos SHALL be uploaded through authenticated permission-checked server handling, validated as bounded raster images, stored outside order/database JSON and referenced by identifiers. Public image delivery SHALL require an enabled shop and an attached published product; staff preview SHALL require current shop permission. Media SHALL NOT contain customer personalisation in object names. Disabling cannot retract copies previously downloaded by a viewer.

#### Scenario: Different hoodie variants
- **WHEN** a seller adds medium blue and large blue variants
- **THEN** each has independent price/availability and a buyer selects an explicit variant

#### Scenario: Unauthorised or disguised image upload
- **WHEN** a caller lacks current shop permission or submits invalid/oversized/non-raster data
- **THEN** upload and canonical media registration are refused without making an object public

### Requirement: Current prices and stable order snapshots
Sellers SHALL be able to increase or reduce a variant price with recorded history. Current public website/app prices SHALL refresh after authorised changes. Order submission SHALL verify the displayed unit prices and printing charges against current server values; changed prices SHALL require review/reconfirmation. Submitted orders SHALL retain product/variant, price, quantity, material, personalisation and terms snapshots. Later catalogue edits SHALL NOT silently rewrite existing orders, payments or refunds. The first release SHALL display current prices without automatically inventing was/now or percentage-discount claims; promotional comparisons require a separately verified price-history rule.

#### Scenario: Seller reduces the price
- **WHEN** the buyer refreshes the enabled catalogue
- **THEN** the current reduced price is displayed while earlier order snapshots remain unchanged

#### Scenario: Buyer submits a stale quote
- **WHEN** a price changed after the buyer reviewed the order
- **THEN** the server refuses the stale quote and asks for review without charging or reserving stock

### Requirement: Optional personalisation
A seller SHALL enable name and/or number printing per product and configure any per-item surcharge. The buyer SHALL review exact spelling, leading-zero-preserving numbers, sizes/colours and the full total before submission. Personalisation SHALL be bounded plain text and stored in private immutable order-line snapshots, never public listings or member rosters. Junior purchases SHALL use an adult/guardian account. Printing SHALL NOT begin automatically from a submitted unpaid request. Personalisation SHALL NOT automatically remove cancellation or faulty-goods rights.

#### Scenario: Printed number begins with zero
- **WHEN** a buyer requests number 007 on an eligible product
- **THEN** the review and order snapshot retain 007 and include any configured printing charge

### Requirement: Verified buyers independent of membership
Visitors MAY browse an enabled public shop. A verified adult account SHALL be required to request an order. Club membership SHALL NOT be required and ordering SHALL NOT create/approve a player membership, guardian relationship or management permission. Buyer identity and verified email SHALL be server-derived. Buyers SHALL see only their own orders; seller permission SHALL not grant private coaching access. A derived customer relationship MAY provide account navigation but SHALL be labelled separately from membership.

#### Scenario: A nonmember orders equipment
- **WHEN** a verified adult submits a valid request
- **THEN** it is recorded under their account without joining the club or exposing member records

#### Scenario: Another buyer guesses an order identifier
- **WHEN** they request its private details or try to change it
- **THEN** access is refused and no customer/personalisation/payment data is returned

### Requirement: Requests, stock reservation and fulfilment
Submission SHALL create a request awaiting staff confirmation, with a clear acknowledgement that stock/payment are not yet confirmed. Staff acceptance SHALL atomically reserve sufficient stock per variant and set a management-configurable payment deadline. Parallel acceptance SHALL NOT oversell; stale writes/retries SHALL preserve CAS/idempotency. Unpaid cancellation/decline/expiry SHALL release reservations once. Marking ready/fulfilled SHALL require the permitted financial state; fulfilling SHALL consume reserved physical stock once. Late payment after expiry SHALL require stock revalidation/manual resolution rather than restoring unavailable stock. Refunds SHALL NOT automatically restock goods; actual returned quantities SHALL be explicitly recorded and bounded by quantities supplied.

#### Scenario: Two requests compete for the last hoodie
- **WHEN** staff accept both concurrently
- **THEN** at most one reserves the last variant and the other requires refreshed stock handling

#### Scenario: An unpaid accepted order expires
- **WHEN** the payment deadline passes
- **THEN** its reservation is released once while its history is retained

### Requirement: Manual payments, refunds and buyer history
There SHALL be no payment gateway in the first release. Only current authorised sellers SHALL record externally received money, including amount/date/method/reference and the authenticated recorder. A buyer's payment claim or uploaded screenshot SHALL NOT establish payment. Financial and fulfilment statuses SHALL remain distinct, with support for unpaid/partial/paid, cancellation/refund follow-up, readiness and collection/fulfilment. Receipts/refunds SHALL use an append-only audited ledger with bounded amounts and duplicate protection. Corrections SHALL retain original entries. Neither recording payment nor refund SHALL move money. Order accounting SHALL be separate from membership payments and entitlements.

#### Scenario: Seller confirms a bank transfer
- **WHEN** the current seller records a valid received amount and reference
- **THEN** the buyer sees the updated payment history and repeating the operation does not credit it twice

#### Scenario: Paid order cancellation
- **WHEN** cancellation is requested/approved
- **THEN** refund follow-up remains explicit and no refund is claimed completed until staff record the external refund

#### Scenario: Correcting a misrecorded amount
- **WHEN** a seller reverses an incorrectly transcribed receipt and records its corrected amount under the same external reference
- **THEN** all original/correction/replacement entries are retained, only active receipts count, and another active use of that reference is refused

### Requirement: Seller terms, messages and data scope
Before publication/order acceptance, the club SHALL configure its seller identity/contact, collection/fulfilment instructions, prices/charges and reviewed terms/cancellation information. Request acknowledgement SHALL be distinguished from contractual acceptance and payment receipt. Exact accepted terms/order details SHALL be retained and a durable confirmation supplied through configured email or a buyer-downloadable record. Transactional notices SHALL use the bounded existing outbox with verified current-Auth recipient checks, leases and idempotency; an outside buyer SHALL NOT be treated as an unverified arbitrary-recipient exception or automatically subscribed to marketing. Public projections SHALL exclude buyer/order/payment/personalisation data; private state/audit/export/media shall enforce current seller or owner-account scope. Retention and seller policy approval SHALL remain launch gates.

#### Scenario: Seller access is revoked
- **WHEN** the former seller attempts a product, price, upload, payment or order-management action
- **THEN** the next server request refuses it even if an old screen is open
