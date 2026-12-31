## ADDED Requirements

### Requirement: Current public catalogue and explicitly saved policies
Public membership prices SHALL come from the current management catalogue, preserve cents and zero prices, and distinguish loading, unavailable and deliberately empty catalogues. Retiring all products SHALL NOT restore fixed historical fees. Public About content SHALL link to current prices instead of presenting imported fees as current. Public policies SHALL use management-saved settings; blank/cleared policy contacts or text SHALL remain unconfigured during reads and SHALL NOT silently satisfy application policy checks. Existing public contacts SHALL remain unchanged until separately authorised edits.

#### Scenario: Management retires all membership types
- **WHEN** the current published catalogue becomes empty
- **THEN** the website shows an empty current catalogue and does not revive historical membership prices

#### Scenario: Policy is not published
- **WHEN** saved policy settings are blank
- **THEN** the public policy page shows an unconfigured state and a read does not populate imported draft text or bypass the application configuration guard

### Requirement: Discoverable practice and gated member app links
The public website SHALL explain open-table practice and link to booking separately from coaching. Management SHALL configure a safe HTTPS member-app address and explicitly confirm readiness before the website replaces its embedded workspace with Member sign-in, Join and booking links to that address. Until confirmation, the embedded workspace SHALL remain available. Links SHALL carry the club and intended workspace view through authentication.

#### Scenario: The app has not been updated
- **WHEN** management has not confirmed the configured app is ready
- **THEN** the website retains its working embedded workspace and booking entry point

#### Scenario: Phone member entry controls
- **WHEN** a visitor opens a public page at a narrow viewport
- **THEN** Member sign-in and the menu button remain completely inside the viewport, Join remains reachable through the phone menu, and secondary-page menus support keyboard expansion and Escape

### Requirement: Independent club websites
The platform's long-term hosting scope SHALL be the national app and shared backend, not a generic club website service. During the pilot the existing Leeside website SHALL remain in this repository with its build target for at least one year of live operation. Separate website repositories SHALL be reviewed only after that period and when more than two clubs participate (three or more), with migration requiring a separate implementation decision. Future clubs MAY maintain their own website repositories/domains/hosting; onboarding SHALL NOT require a per-club app/backend copy or website folder here.

#### Scenario: Pilot is younger than one year
- **WHEN** website repository extraction is considered before one year of live pilot operation
- **THEN** the work remains deferred and the existing Leeside website/app layout and build targets are retained

#### Scenario: Growth review gate is reached
- **WHEN** the platform has operated live for at least one year and more than two clubs participate
- **THEN** the owner reviews extraction using pilot evidence without automatically moving code or creating repositories

#### Scenario: Onboard an existing club website
- **WHEN** an operator creates a club and configures its approved website address
- **THEN** the app supports that club without importing, building or deploying its website code

### Requirement: Verified external website navigation
The app SHALL maintain an approved HTTPS website URL per club with authorized changes and audit history. A website URL SHALL NOT convey app permissions or carry authentication tokens; arbitrary caller-supplied redirect targets SHALL NOT be accepted.

#### Scenario: Player opens another club website
- **WHEN** a multi-club player selects Dublin's website in Dublin's app context
- **THEN** the app opens Dublin's approved external URL without granting that website access to private app records

#### Scenario: Website unavailable
- **WHEN** a club has no approved website or its site is unavailable
- **THEN** app operations remain usable independently of that website

### Requirement: Website links into app workflows
Independent websites SHALL be able to link to stable HTTPS app routes for a club, joining, events and administration. The app SHALL validate club/event identifiers, preserve permitted destinations through sign-in and enforce club authorization. Unknown identifiers SHALL show a safe unavailable state. Website-editor status SHALL NOT itself grant app-management permission.

#### Scenario: Visitor follows a tournament link
- **WHEN** a website visitor follows an app event link and signs in where required
- **THEN** the app opens the permitted event in the selected club context without treating the link as proof of membership

#### Scenario: Admin follows a website management link
- **WHEN** an editor follows a link to app administration
- **THEN** individual app sign-in and explicit club permissions determine access

### Requirement: App club content and optional public feeds
Authorized club groups SHALL manage app details, news, photographs, announcements and events according to scoped permissions. Independent website content management SHALL remain separate. Optional read-only public feeds SHALL expose only deliberately published fields and stable app links. Automatic website synchronization SHALL NOT be promised without an implemented connector.

#### Scenario: Initial public contacts
- **WHEN** the Leeside profile is populated for the pilot
- **THEN** the app uses the owner-approved Wix inventory contacts, address and social links as defaults without repeating the approval request; unavailable fields remain empty until an authorized editor supplies them and all values remain editable

#### Scenario: Leeside public content reuse
- **WHEN** approved Leeside public text, branding or photographs are selected for the pilot
- **THEN** the migration register records the owner's 1 November 2026 confirmation that reuse consent has been obtained and retains source/publication attribution; current timetable/contact accuracy remains separate from reuse permission

#### Scenario: Publish app announcement
- **WHEN** an authorized club editor publishes an announcement
- **THEN** it appears in that club's app context and enabled public feeds without automatically editing an independent website

#### Scenario: Website consumes public events
- **WHEN** an independent website opts into the public event feed
- **THEN** it receives published event details and app links without private member records, reflections, drafts or privileged credentials

#### Scenario: Share published news
- **WHEN** an authorized editor shares a published item
- **THEN** the app supplies a public-safe canonical app/event link or approved external event link and share-ready text, with automated Facebook posting deferred until separately authorized

### Requirement: Accessible national app identity
Club profiles and navigation SHALL retain the national app identity and support keyboard operation, visible focus, text scaling, labelled controls and sufficient contrast.

#### Scenario: Keyboard navigation
- **WHEN** a player navigates club profiles and website links by keyboard
- **THEN** each action is reachable, visibly focused and labelled with its destination

### Requirement: Modern, honest public club website presentation
The Leeside public website SHALL present the club through a current, responsive, accessible design: mobile-first layout, readable scalable typography, light and dark colour schemes following the visitor's system preference, restrained motion that is disabled under reduced-motion preferences, and a navigation that remains available on narrow screens. Visible content SHALL come only from owner-confirmed or source-attributed material (timetable, address, contact, published prices, coaches, source links); the website SHALL NOT display invented testimonials, ratings, statistics, news, photographs or membership claims. Search/social metadata and structured data SHALL contain only the same confirmed facts. Sign-in/join entry points SHALL describe truthfully what happens (synthetic preview, live sign-in, or email enquiry) and SHALL NOT imply a booking, registration or payment that was not submitted.

#### Scenario: Visitor on a phone
- **WHEN** a visitor opens the website at a 320 to 430 pixel width
- **THEN** the navigation is reachable through a keyboard-operable menu, no horizontal scrolling occurs, the primary join/enquiry action stays reachable, and text remains legible when scaled

#### Scenario: Visitor prefers dark mode or reduced motion
- **WHEN** the visitor's system requests a dark colour scheme or reduced motion
- **THEN** the website uses accessible dark colours with sufficient contrast and omits scroll/entrance animation without losing content

#### Scenario: Next confirmed session
- **WHEN** the visitor views the website
- **THEN** it shows the next session computed from the owner-confirmed weekly timetable in Europe/Dublin local time, states that public-holiday exceptions must be confirmed with the club, and shows a plain timetable if the calculation is unavailable

#### Scenario: Source material is missing
- **WHEN** news, photographs, policies or calendar items have not been imported from the existing Wix website
- **THEN** the page links honestly to the existing source or the club contact instead of inventing placeholder articles or imagery

#### Scenario: Search and social sharing
- **WHEN** the website is shared or indexed
- **THEN** its title, description and structured data describe the club, address, contact and published sessions accurately and contain no unconfirmed claims

### Requirement: Media storage limits (deferred until post images are built)
Images attached to posts, news or events SHALL be stored in file storage, not in the club's database record, so that the database stays within its size limit. Each uploaded image SHALL be resized and compressed before storage, to no more than 1600 pixels on its longest side and no more than 500 KB per file. Each post SHALL allow at most four images. Accepted formats SHALL be JPEG, PNG and WebP. The platform SHALL track total file storage against the plan limit (1 GB on the Supabase free plan), warn the owner at 70 percent, and refuse new uploads at 90 percent. Replaced or removed images SHALL be deleted from storage. Limits are reviewed before a paid plan is chosen.

#### Scenario: Oversized image refused
- **WHEN** an editor uploads an image larger than 500 KB after compression
- **THEN** the app refuses it with a message stating the limit, and nothing is stored

#### Scenario: Storage warning
- **WHEN** total file storage reaches 70 percent of the plan limit
- **THEN** the owner sees a warning in Management and the work queue

### Requirement: Plain-text posts
Posts, news items and pages SHALL be stored and shown as plain text. A title SHALL be at most 120 characters and a body at most 10,000 characters. Titles and bodies SHALL NOT contain angle brackets or javascript: links; such entries are refused with a message asking for plain text. Links to other pages, if added later, SHALL be limited to https and mailto addresses.

#### Scenario: Post with markup refused
- **WHEN** an editor saves a post whose body contains a script tag or an angle bracket
- **THEN** the system refuses the save and asks for plain text

### Requirement: Landing page rally animation
The website landing page SHALL show a decorative table tennis rally: a paddle and a ball drawn in SVG and animated with CSS only. The animation SHALL NOT load image or 3D model files, SHALL be decorative (hidden from assistive technology), and SHALL stop for visitors who request reduced motion.

#### Scenario: Reduced motion
- **WHEN** a visitor has requested reduced motion
- **THEN** the paddle and ball stay still and the page remains readable

## Decision record: About page and automatic club details (6 December 2026)

- **About page:** the full About content from the club's website (https://leesidetabletennis.wixsite.com/home/about), including the sessions, membership prices, pay-as-you-go prices, the coaching team and the contact block. Website template text and form labels are left out.
- **Automatic club details:** the club's privacy contact and safeguarding contact, and the approved policy text, default to the website's published details until the club saves its own in Management. Contact details: the club's public email and phone from the website. The owner can change them at any time in Management.
- **Governance note:** the owner chose automatic publication of these details. Applicants agree to the policy text shown on the join form.

## Decision record: no links or copy from the old website (6 December 2026)

- The news archive, the event archive and each news and event page show only the club's content on the new website. No "originally published" note and no link to the old website is shown.
- The Policies, About and coaching links point to the pages on the new website.
- The calendar feed no longer includes links to the old website.
- The old website addresses are removed from the content data, so none are shown or exported.

## Decision record: old-site details brought across (7 December 2026)

- The coaching team (name and role), contact details (email, phone, address), social links (Facebook, Instagram, X) and membership and pay-as-you-go prices are shown on the home page, and the email, phone and social links are in the footer.
- Two news posts not yet on the new site are added: "2026 Ulster Open" and "Regular training cancelled for Sunday 6 December". Their wording was taken from a summary of the old pages, and their posting dates are not known, so the club should check them.
- Open for the club to confirm: the Instagram address (the old site links to a Munster account name), the prices, and each coach's role and photo permission.
- No link to the old site is shown.


### Requirement: Existing Leeside domains and email continuity
Domain cutover SHALL preserve existing mail services and use individually authorized account access, a complete DNS inventory, tested HTTPS/redirect/Auth behavior and a rollback plan. The main domain and mail-forward recipient SHALL be confirmed by club management. The reported owned domains are leesidetabletennis.com and leesidetabletennis.ie; recommending .ie as primary SHALL NOT constitute approval or proof of configured routing.

#### Scenario: Website moves while mail remains hosted
- **WHEN** the administrator changes website DNS or nameservers
- **THEN** existing MX, mail-host and provider authentication/service records remain functional and mail receipt/replies are tested before acceptance
