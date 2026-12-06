# Visual design

## ADDED Requirements

### Requirement: Larger Leeside public crest
The public website SHALL increase its existing Leeside crest display by approximately 50–60 percent from the previous 88-pixel size, targeting 136 pixels on home and secondary pages. It SHALL use the existing higher-resolution approved crest, preserve its aspect ratio and accessible club-home name, and keep sign-in, Join and menu controls usable at phone widths. Dropdown navigation SHALL remain scrollable on short viewports. National app branding SHALL remain independent.

#### Scenario: Visitor views the larger crest on a phone
- **WHEN** a visitor opens a public page at a 320-pixel or wider viewport
- **THEN** the crest is larger, visible header controls remain within the viewport, and Join remains reachable through the menu

### Requirement: Leeside regional flag placement
The Leeside public website SHALL place one decorative red-and-white Cork county-colour strip at the bottom edge of each public-page footer, below its identity/contact content, with the visible label "Cork, Ireland" near the club address. It SHALL NOT place that strip beside or immediately below the Irish tricolour in the top/header area. The existing Irish tricolour positions and club crest SHALL be preserved. This local identity treatment SHALL NOT become national platform branding or a language-selection control.

#### Scenario: Visitor views a public page
- **WHEN** a visitor opens the home page or a secondary public page
- **THEN** one Cork county-colour strip appears below the footer contact content, the Cork location label appears by the address, and no Cork strip appears beside the Irish tricolour in the top/header area

#### Scenario: Footer on a phone or with assistive technology
- **WHEN** the footer is viewed on a phone or read by a screen reader
- **THEN** the location label wraps without horizontal overflow or obscuring links, and the decorative strip is hidden from assistive technology

### Requirement: One shared design system
The website and the member app SHALL draw colours, type, spacing, radius, focus and elevation from one shared set of design tokens in the shared UI package. Each application SHALL keep its own entry stylesheet and SHALL NOT define its own palette, fonts or spacing scale outside those tokens. Light and dark appearance SHALL both be defined through the tokens and SHALL follow the viewer's system setting.

#### Scenario: Consistent appearance across the two sites
- **WHEN** the website and the member app render the same button, card or form field
- **THEN** both use the same token values and look the same apart from the club or platform name

#### Scenario: Dark mode follows the device
- **WHEN** a viewer's device is set to dark appearance
- **THEN** both sites render with the dark token set and remain readable

### Requirement: Independent, scoped stylesheets
Each application SHALL own its stylesheet, built from the shared utility framework and tokens. Styles for one screen SHALL NOT leak into another. Legacy per-section stylesheets SHALL be migrated into the shared system before the redesign is accepted.

#### Scenario: A screen change does not restyle another screen
- **WHEN** the attendance screen styles are changed
- **THEN** the membership and booking screens render unchanged

### Requirement: Shared layout structure
The member app SHALL present every signed-in area inside one application shell with a page header, a primary navigation, and content organised into titled sections. On wide screens navigation SHALL be a persistent side panel. On phone-width screens navigation SHALL collapse into a menu button that opens a full-width list. Forms SHALL use a two-column grid on wide screens and a single column on phones. Lists of records SHALL use tables on wide screens and stacked cards on phones.

#### Scenario: Phone navigation
- **WHEN** a member opens the app on a 360-pixel-wide phone
- **THEN** the navigation is available from a menu button and every screen fits without horizontal page scrolling

#### Scenario: Records on a phone
- **WHEN** a manager views the people list on a phone
- **THEN** each person appears as a card showing the full name, nickname when recorded, and membership status

### Requirement: Accessible forms and controls
Every input SHALL have a visible label. Required and optional fields SHALL be marked in text, not colour alone. Validation messages SHALL be linked to their field and announced to assistive technology. Interactive targets SHALL be at least 44 by 44 CSS pixels on touch screens. Focus SHALL be visible on every control.

#### Scenario: Validation error on a name field
- **WHEN** a manager submits a player with only a first name
- **THEN** the second name field shows a message linked to the field, and screen readers announce it

### Requirement: Contrast and motion
Text and interface colours SHALL meet WCAG 2.2 AA contrast minimums in both light and dark appearance. Animation and transitions SHALL be disabled or reduced when the viewer requests reduced motion.

#### Scenario: Reduced motion
- **WHEN** a viewer has requested reduced motion
- **THEN** page transitions and menu animations do not play

### Requirement: Responsive without horizontal scrolling
Every page SHALL fit the viewport width from 360 pixels upward. Only data tables MAY scroll horizontally, and only inside their own container.

#### Scenario: Wide table on a phone
- **WHEN** a table is wider than the phone screen
- **THEN** only the table scrolls, and the page itself does not

### Requirement: Verified visually and automatically
Browser checks SHALL cover the signed-in shell, the people and membership screens, and the public website at phone and desktop widths. Automated accessibility checks SHALL run on those screens. Screenshots SHALL be produced for owner review before each visual release.

#### Scenario: Owner review before release
- **WHEN** a visual release is prepared
- **THEN** the owner receives screenshots of the phone and desktop versions of the membership and people screens

### Requirement: Layout pattern for management screens
Management screens SHALL use the following pattern, which is the common standard for administrative tools:
- A persistent, grouped side navigation on wide screens, with sections collapsed into a scrollable bar or menu on phones.
- One section per page or sub-tab. Long single-page scrolling is not allowed for areas with more than one task.
- A list-and-editor (master-detail) layout: the list of records on the left and the editor on the right on wide screens; stacked on phones.
- Forms use two columns from the large breakpoint upward, with headings, submit actions, and wide fields spanning both columns. Phones use one column.
- Inputs, selects and textareas share one visual style: full width, consistent border, radius, padding, and focus ring.
- Demonstration and preview content SHALL NOT appear in the live member app; it belongs only to synthetic previews and the public website.

#### Scenario: Forms on a laptop
- **WHEN** a manager opens a people or membership form on a screen 1024 pixels wide or wider
- **THEN** the fields are arranged in two columns and the submit action spans the full width

#### Scenario: Live app shows only the workspace
- **WHEN** a signed-in member opens the live member app
- **THEN** the page shows the club workspace without demonstration or roadmap sections

## ADDED Requirements (club colours, 1 December 2026)

### Requirement: Club colours reflect Ireland and Cork, and meet contrast
The public website and the workspace SHALL use an Irish green as the primary colour and a Cork red as a sparing accent, with a cream background and dark ink. Every text and background pair SHALL meet WCAG 2.2 success criterion 1.4.3 (Contrast Minimum, Level AA): at least 4.5:1 for normal text and 3:1 for large text, in light and dark mode. Colours SHALL be applied through theme tokens, and no card, panel or text colour may be fixed while the page background follows the theme.

#### Palette and reasons
| Token | Light | Dark | Use | Reason |
|---|---|---|---|---|
| `--primary` | `#13532f` | `#0f3d24` | header, primary buttons | Dark shade of Irish green. White text on it is 9.1:1. |
| `--link` | `#13532f` | `#ffb4a9` | links | 9.1:1 on white (light); 9.5:1 on dark cards (dark). |
| `--accent` | `#ffb4a9` | `#ffb4a9` | header hover, highlights on dark | Light Cork red: 5.4:1 on the header; 10.8:1 on dark backgrounds. |
| buttons | `#13532f`, hover `#0d3a20` | same | news and calendar buttons | White text on green, 9.1:1. |

#### Source check (1 December 2026)
- **Irish green:** the official reference is Pantone 347. Sources give the hex as `#009A49` (attributed to the Irish Government specification, not opened) and `#169B62` (Wikipedia). The official green passes only large text on white (3.7:1), so it is used for decoration only. The dark shade `#13532f` is a designed shade of the official green.
- **Cork red:** no official hex code was found. The County Cork flag uses pure red `#FF0000`, which fails text contrast on white. The text-safe red used here (`#c8102e` on white, 5.9:1) is a designed shade; the light red `#ffb4a9` is for dark backgrounds only.
- **Standard:** WCAG 2.2 SC 1.4.3 (W3C Understanding document). Ratios are exact; computed values are not rounded up.

#### Scenarios
- **WHEN** the site is shown in dark mode
- **THEN** all card titles, body text, links and buttons meet 4.5:1 against their backgrounds
- **WHEN** a new colour is proposed
- **THEN** its text and background pairs are checked against 1.4.3 and recorded here before it is used

#### Open item
The club should confirm the palette, and Cork GAA's official colour references should be checked before any printed or official-kit use.

## Decision record: palette confirmed (2 December 2026)

- **Cork GAA county colours:** red and white (Wikipedia, Cork GAA). No official hex or Pantone reference for Cork GAA was found on public sources. Check gaacork.ie or request the brand assets before any official-kit use.
- **Palette kept:** Irish green primary (`#13532f`, dark shade of Pantone 347), Cork red accent (`#c8102e` on light, `#ffb4a9` on dark), white surfaces, cream background `#f4f1e9`, ink `#17231f`. Red and white are the county colours; green is the Irish colour.
- **Why:** every text pair meets WCAG 2.2 AA (see the 1 December entry above). Official values for the county colours are not published, so the shades are chosen for contrast and recorded as designed shades.
- **Next:** if Cork GAA or the club supplies official hex values, update the tokens in `apps/club-web/src/styles.css` and record the change here.

## Decision record: accent and Irish flag (2 December 2026)

- **Accent changed from light pink to light orange `#ffa35c`.** Pink read as soft and did not suit a sports club. Orange is the Irish flag's orange, and passes contrast on dark backgrounds (8.2:1 on dark cards, 4.6:1 on the green header).
- **Irish flag added as a thin tricolour strip** under the header and at the top of the footer on every page. The colours are green `#169b62`, white and orange `#ff883e`, the flag's colours from the Wikipedia flag reference. The strip is decorative and hidden from screen readers.
- **Scenario:** WHEN any page is viewed THEN the tricolour strip shows under the header and at the top of the footer, without affecting content or contrast.

## Decision record: logo, colours bars and caching (2 December 2026)

- **Logo:** the header logo is 64 px (was 44 px) so it is clearly visible on every page.
- **Irish tricolour:** a thicker 8 px strip under the header and at the top of the footer. Colours: green `#169b62`, white, orange `#ff883e`.
- **Cork colours:** an 8 px red and white strip at the foot of the footer, labelled as the county colours. Cork has no official flag design; the county colours are red and white (Wikipedia, County colours). The red is `#c8102e`.
- **Caching:** HTML pages are served with `Cache-Control: no-cache`, so a new deploy shows at once. Built assets carry a content hash and are cached for a year. The calendar feed keeps its calendar content type.

## Decision record: site menu behaviour (6 December 2026)

- **Pattern:** WAI-ARIA disclosure navigation. Each group is a real button with `aria-expanded` and `aria-controls`, and its panel is shown with the `hidden` attribute.
- **Behaviour:** one group is open at a time. The open group closes on Escape, on a tap or click outside the menu, and after a link is chosen. Works the same on phones, tablets, laptops and with the keyboard.
- **Layout:** the full menu is shown from 1024 px upwards. Below 1024 px the menu opens from the menu button and the groups stack.
- **Scope:** the home page and the inner pages use the same menu component (`apps/club-web/src/SiteMenu.tsx`), with the same groups (`site-nav.ts`).

## Decision record: signed-in header and readable policy pages (6 December 2026)

- **Signed-in header:** when a visitor is signed in, the header shows **My account** (linking to Table bookings) in place of **Member sign-in** and **Join the club**. Until the sign-in state is read, neither button is shown, so nothing flashes. The state updates straight away after signing in or out.
- **Why:** a signed-in person should not be asked to sign in again, or see an invitation to join they have already accepted or started.
- **Policies and About:** plain text is laid out as headings, bullet lists and paragraphs. Long pages (Policies) show a contents list linking to each section. Old-site source lines are removed.
- **Still to add:** a sign-out option in the header, so people can sign out from the public site as well as from the portal.

## Decision record: sign-in guidance hidden once signed in (6 December 2026)

- Sign-in and joining guidance is shown to signed-out visitors only. A signed-in person sees a short line pointing to Table bookings, not the sign-in instructions.
- Basis: web.dev recommends making account access obvious once someone is signed in, and Adobe and others show sign-in only to those who need it. No single standard prescribes this exact layout; it is a design choice that follows that guidance.
