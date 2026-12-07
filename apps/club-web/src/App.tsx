import { useEffect, useRef, useState } from "react";
import { nextWeeklySession, memberWorkspaceLink, pilotClubId } from "@tti/domain";
import {
  BrandMark,
  Card,
  Pill,
  SectionHeading,
  ClubPortal,
  ClubPublished,
  ClosureNotice,
  usePublishedClubStatus,
  clubServicesEnabled,
} from "@tti/ui";
import { CALENDAR_FEED, upcomingEvents } from "./content/calendar";
import { MapLinks } from "./MapLinks";
import { CLUB_CONTACT_DETAILS, CLUB_PRICES, COACHING_TEAM, POLICIES_TEXT } from "./content/wix-content";
import { clubStructuredData } from "./structured-data";
import { websiteSessions } from "./sessions";
import { SiteMenu } from "./SiteMenu";
import { useSignedIn } from "@tti/ui";

const address =
  "James Kenneally Sports Hall, Hollyhill Lane, Gurranabraher, Cork, T23 W880";
const enquiry =
  "mailto:leesidettie@gmail.com?subject=Leeside%20first%20session%20enquiry";
const ticker = [
  "All ages",
  "All abilities",
  "Five sessions a week",
  "Gurranabraher, Cork",
  "Coaching available",
  "Beginners welcome",
];
const faq = [
  [
    "Who can play at Leeside?",
    "Every weekly session is listed for all ages and abilities. A parent or guardian should make the enquiry for a junior player.",
  ],
  [
    "Where are the sessions?",
    `All five sessions take place at ${address}.`,
  ],
  [
    "How do I pay?",
    "Payments are arranged directly with the club. There is no online payment on this website.",
  ],
  [
    "Do sessions run on public holidays?",
    "Public-holiday closures are shown on the club calendar. Please confirm with the club before travelling.",
  ],
  [
    "Is coaching available?",
    "The club's coaches are introduced on the About page. Contact Leeside about current coaching availability.",
  ],
] as const;

const dublinDay = (now: number) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Dublin",
    weekday: "long",
  }).format(now);

function nextSessionText(now: number) {
  const next = nextWeeklySession(websiteSessions, now);
  if (!next) return null;
  const { session, daysAhead, inProgress } = next;
  const when = inProgress
    ? "Happening now"
    : daysAhead === 0
      ? "Today"
      : daysAhead === 1
        ? "Tomorrow"
        : session.day;
  return { when, session };
}

export function App() {
  const [menu, setMenu] = useState(false);
  const [tickerPaused, setTickerPaused] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const { closures, tableBookingsEnabled, features, memberAppUrl } = usePublishedClubStatus();
  const signedIn = useSignedIn();
  const memberLink = memberWorkspaceLink(memberAppUrl, pilotClubId);
  // Prices come from the club's membership types. The figures from the old site are shown until the club has entered them.
  const [livePlans, setLivePlans] = useState<{ name: string; price: number | null; months: number }[] | null>(null);
  useEffect(() => {
    const base = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const slug = import.meta.env.VITE_DEFAULT_CLUB_SLUG as string | undefined;
    if (!base || !slug) return;
    (async () => {
      try {
        const join = await fetch(`${base}/functions/v1/club-public?join=${encodeURIComponent(slug)}`);
        if (!join.ok) return;
        const { id } = (await join.json()) as { id: string };
        const response = await fetch(`${base}/functions/v1/club-public?club=${encodeURIComponent(id)}`);
        if (!response.ok) return;
        const data = (await response.json()) as { plans?: { name: string; price: number | null; months: number }[] };
        if (Array.isArray(data.plans) && data.plans.length) setLivePlans(data.plans);
      } catch {
        // The fallback prices stay on the page.
      }
    })();
  }, []);
  const priceList = livePlans
    ? livePlans.map((p) => ({ label: p.name, price: p.price ? `€${Math.round(p.price / 100)}` : "Ask the club", note: p.months ? `for ${p.months} months` : "per session" }))
    : CLUB_PRICES;
  const bookingLink = memberWorkspaceLink(memberAppUrl, pilotClubId, "booking");
  // Opens the portal's Table bookings view. A browser does not announce a repeated address, so the change is sent directly.
  const openAccount = (event: { preventDefault: () => void }) => {
    if (!bookingLink.startsWith("#")) return;
    event.preventDefault();
    if (window.location.hash !== bookingLink) window.location.hash = bookingLink.slice(1);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    document.getElementById("club-portal")?.scrollIntoView({ block: "start" });
    setMenu(false);
  };
  const structuredDataHadClosures = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!closures.length && !structuredDataHadClosures.current) return;
    const script = document.querySelector<HTMLScriptElement>(
      "#club-structured-data",
    );
    if (script)
      script.textContent = JSON.stringify(
        clubStructuredData(websiteSessions, closures),
      );
    structuredDataHadClosures.current = closures.length > 0;
  }, [closures]);
  useEffect(() => {
    if (!menu) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(false);
    };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [menu]);
  // Entrance animation is progressive: content is visible unless the browser
  // supports IntersectionObserver and the visitor has not asked for less motion.
  useEffect(() => {
    const element = root.current;
    if (
      !element ||
      typeof IntersectionObserver === "undefined" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    element.classList.add("reveal-ready");
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    element.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const next = nextSessionText(now);
  const today = dublinDay(now);
  return (
    <div className="club-site" ref={root}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="club-header">
        <a
          className="club-brand"
          href="#top"
          aria-label="Leeside Table Tennis Club home"
        >
          <img className="club-logo" src="/icon-512.png" alt="" width="136" height="136" />
          <span className="sr-only">Leeside Table Tennis Club</span>
        </a>
        <nav
          id="site-menu"
          aria-label="Main navigation"
          className={menu ? "is-open" : undefined}
        >
          <SiteMenu
            features={features}
            hrefOf={(item) => (item.home === "#club-portal" && memberAppUrl ? bookingLink : item.home)}
            onNavigate={() => setMenu(false)}
          />
          {signedIn === "out" && <a className="mobile-join" href={memberAppUrl && features.applications !== false ? memberLink : "#join"} onClick={() => setMenu(false)}>Join the club</a>}
          {signedIn === "in" && <a className="mobile-join" href={bookingLink} onClick={openAccount}>My account</a>}
        </nav>
        {signedIn === "out" && <a className="text-link member-sign-in" href={memberLink}>Member sign-in</a>}
        {signedIn === "in" && <a className="text-link member-sign-in" href={bookingLink} onClick={openAccount}>My account</a>}
        {signedIn === "out" && (
          <a className="header-action" href={memberAppUrl && features.applications !== false ? memberLink : "#join"}>
            Join the club ↗
          </a>
        )}
        <button
          className="menu-toggle"
          aria-expanded={menu}
          aria-controls="site-menu"
          onClick={() => setMenu((open) => !open)}
        >
          <span className="sr-only">{menu ? "Close menu" : "Open menu"}</span>
          <span aria-hidden="true" className="menu-icon" />
        </button>
      </header>
      <div className="tricolour" aria-hidden="true"><span /><span /><span /></div>

      <main id="main">
        <span id="top" />
        <p className="site-preview">
          {clubServicesEnabled
            ? signedIn === "in"
              ? "You are signed in. Payments are arranged directly with Leeside."
              : "Sign in to the member workspace for club services. Payments are arranged directly with Leeside."
            : "Website preview · Online registration and live reservations are not yet available. Contact the club for actual arrangements."}
        </p>

        <ClosureNotice items={closures} />
        <section className="hero">
          <div className="hero__copy">
            <Pill>Based in Cork · Open to all levels</Pill>
            <h1>
              Find your rhythm.
              <br />
              <em>Own the table.</em>
            </h1>
            <p>
              Friendly sessions, focused coaching and competitive play, built
              around a community that keeps everyone moving.
            </p>
            <div className="hero__actions">
              <a className="primary-link" href={memberAppUrl && features.applications !== false ? memberLink : "#join"}>
                Start playing
              </a>
              <a className="text-link" href="#sessions">
                See weekly sessions <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>
          <div className="hero__visual">
            <div
              className="court"
              role="img"
              aria-label="Illustration of a table tennis table"
            >
              <svg className="net-svg" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <defs>
                  <pattern id="rally-mesh" width="6" height="6" patternUnits="userSpaceOnUse">
                    <path d="M0 0H6M0 0V6" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="0.8" fill="none" />
                  </pattern>
                </defs>
                <rect className="net-svg__post" x="0" y="0" width="4" height="40" />
                <rect className="net-svg__post" x="196" y="0" width="4" height="40" />
                <rect x="4" y="6" width="192" height="30" fill="url(#rally-mesh)" />
                <rect className="net-svg__tape" x="0" y="2" width="200" height="4" />
              </svg>
              <svg className="rally" viewBox="0 0 300 200" aria-hidden="true" focusable="false">
                <defs>
                  <g id="rally-bat">
                    <path className="rally__handle" d="M -4 4 L -5.5 42 Q 0 48 5.5 42 L 4 4 Z" />
                    <path className="rally__blade" d="M -16 -34 C -22 -34 -24 -20 -22 -8 C -20 4 -10 9 -4 7 L 4 7 C 10 9 20 4 22 -8 C 24 -20 22 -34 16 -34 Z" />
                    <path className="rally__rubber" d="M -12 -30 C -16 -30 -18 -20 -16 -9 C -14 1 -8 4 -4 3 L 4 3 C 8 4 14 1 16 -9 C 18 -20 16 -30 12 -30 Z" />
                    <path className="rally__shine" d="M -9 -24 Q -10 -16 -8 -10" />
                  </g>
                </defs>
                {/* bounce marks: the ball lands once on the south half, then once on the north half */}
                <g transform="translate(150 150)">
                  <ellipse className="rally__ripple rally__ripple--south" rx="10" ry="4" />
                </g>
                <g transform="translate(150 50)">
                  <ellipse className="rally__ripple rally__ripple--north" rx="10" ry="4" />
                </g>
                {/* north bat, handle outside the north end, blade facing south */}
                <g transform="translate(150 14)">
                  <g className="rally__bat">
                    <g transform="rotate(180) scale(0.6) translate(0 12)"><use href="#rally-bat" /></g>
                  </g>
                </g>
                {/* south bat, handle outside the south end, blade facing north */}
                <g transform="translate(150 186)">
                  <g className="rally__bat rally__bat--south">
                    <g transform="scale(0.6) translate(0 12)"><use href="#rally-bat" /></g>
                  </g>
                </g>
                {/* the ball travels north and south along the centre line */}
                <g transform="translate(150 14)">
                  <g className="rally__ball-y">
                    <circle className="rally__ball" r="6" />
                    <circle className="rally__ball-shine" cx="-2" cy="-2" r="1.8" />
                  </g>
                </g>
              </svg>
            </div>
            {next && (
              <aside className="next-session" aria-live="polite">
                <span className="next-session__label">Next session</span>
                <strong>
                  {next.when} · {next.session.time}
                </strong>
                <span>
                  {next.session.title} · {next.session.venue}
                </span>
                <small>Confirm public-holiday closures with the club.</small>
              </aside>
            )}
          </div>
        </section>

        <div className="ticker">
          <button
            className="ticker__toggle"
            type="button"
            aria-pressed={tickerPaused}
            aria-label={
              tickerPaused
                ? "Play scrolling banner"
                : "Pause scrolling banner"
            }
            onClick={() => setTickerPaused((paused) => !paused)}
          >
            {tickerPaused ? "Play" : "Pause"}
          </button>
          <div
            className="ticker__track"
            aria-hidden="true"
            style={{ animationPlayState: tickerPaused ? "paused" : "running" }}
          >
            {[...ticker, ...ticker].map((text, i) => (
              <span key={i}>{text}</span>
            ))}
          </div>
        </div>

        <section className="section bento-section" aria-label="At a glance">
          <div className="bento">
            <Card className="tile tile--stat reveal">
              <strong>5</strong>
              <span>sessions every week</span>
            </Card>
            <Card className="tile tile--wide reveal">
              <p className="eyebrow">Play your way</p>
              <h2>All ages. All abilities.</h2>
              <p>
                Whether you are picking up a bat for the first time or training
                towards school, provincial and national competition, there is a
                session for you.
              </p>
            </Card>
            <Card className="tile tile--accent reveal">
              <p className="eyebrow">Find us</p>
              <h2>Gurranabraher, Cork</h2>
              <p>{address}</p>
              <MapLinks />
            </Card>
            <Card className="tile reveal">
              <p className="eyebrow">Coaching</p>
              <h2>Learn from the club’s coaches</h2>
              <p>
                Ben Haughton, Gary Mahoney, Conall Conroy, Jean Auchapt and
                Alessandra Fada are introduced on the About page.
              </p>
            </Card>
            <Card className="tile reveal">
              <p className="eyebrow">Keep improving</p>
              <h2>Track your progress</h2>
              <p>
                Match history and coach-published development goals are part of
                the member app as the club pilot rolls out.
              </p>
            </Card>
          </div>
        </section>

        <section className="sessions section" id="sessions">
          <SectionHeading
            eyebrow="Weekly timetable"
            title="A session for every player"
            action={<a href="#membership">View membership →</a>}
          />
          <p className="source-note">
            Club-confirmed timetable · Europe/Dublin local time. The existing
            club website states public-holiday closures; check with the club for
            exceptions.
          </p>
          <ol className="session-list">
            {websiteSessions.map((session) => (
              <li
                key={session.id}
                className={`session reveal${session.day === today ? " session--today" : ""}`}
              >
                <span className="session__day">{session.day.slice(0, 3)}</span>
                <div>
                  <h3>
                    {session.title}
                    {session.day === today && <Pill tone="good">Today</Pill>}
                  </h3>
                  <p>
                    {session.audience} · {session.venue}
                  </p>
                </div>
                <time>{session.time}</time>
              </li>
            ))}
          </ol>
        </section>

        <section className="section" id="open-tables">
          <SectionHeading eyebrow="Open practice" title="Open tables" />
          <p>Book a player place for the whole session to practise with others. This is separate from coached training. Reservable tables have two places; you can add a partner for the second place. Booking opens fourteen days before a published session. Holidays, closures and the club booking switch apply.</p>
          {tableBookingsEnabled === false ? <p role="status">New bookings are temporarily paused. You can still manage existing bookings.</p> : <p>Published sessions and current availability are shown in the Table bookings section below. A website visit does not reserve a place.</p>}
          <a className="primary-link" href="#club-portal">Go to Table bookings</a>
        </section>

        <section className="section" id="about">
          <SectionHeading
            eyebrow="Your Cork club"
            title="Play, belong and improve"
          />
          <div className="about reveal">
            <p>
              Leeside welcomes players who want to play for fun or develop
              towards school, provincial and national competition. Five weekly
              sessions take place at {address}.
            </p>
            <p>
              Contact the club about current coaching availability.
            </p>
            <a href="/about">
              Read the About and coaching page →
            </a>
          </div>
        </section>

        <div className="surface">
          {tableBookingsEnabled === false && <aside className="closure-notice" role="status">Table bookings are temporarily paused. Published opening hours still apply; contact Leeside about existing bookings.</aside>}
          <ClubPublished />
          {memberAppUrl ? <section className="section" id="club-portal">
            <h2>Members &amp; bookings</h2>
            <p>Use your TT Clubs account for Leeside membership, table bookings, attendance and match records.</p>
            <a className="primary-link" href={memberLink}>Member sign-in</a>{" "}
            <a href={bookingLink}>Book a table</a>
          </section> : <ClubPortal suggestedPolicy={POLICIES_TEXT.slice(1).join("\n\n")} />}
        </div>

        <section className="membership section" id="membership">
          <div className="reveal">
            <p className="eyebrow">Flexible membership</p>
            <h2>
              More time at the table.
              <br />
              Less admin.
            </h2>
            <p>
              Choose full, partial or pay-as-you-go membership. Arrange payments
              directly with the club. Online membership management and optional
              email acknowledgements are being prepared for the pilot.
            </p>
            {!clubServicesEnabled && (
              <>
                <ul className="price-cards">
                  <li>
                    <strong>Full</strong>
                    <span className="price">€190</span>
                    <span>six months · five weekly sessions</span>
                  </li>
                  <li>
                    <strong>Partial</strong>
                    <span className="price">€100</span>
                    <span>six months · one weekly session</span>
                  </li>
                  <li>
                    <strong>Pay as you go</strong>
                    <span className="price">€10 / €5</span>
                    <span>per adult / per child, per session</span>
                  </li>
                </ul>
                <p className="source-note">
                  Published on the existing club About page, recorded 6
                  November 2026. Confirm current prices and availability with
                  Leeside; these are not live account entitlements.
                </p>
              </>
            )}
            {clubServicesEnabled && (
              <p>
                Current membership types are listed in Published by Leeside
                above. Management can update them at any time.
              </p>
            )}
          </div>
          <Card className="join-card reveal" id="join">
            <Pill tone="good">New players welcome</Pill>
            <h3>Ready for your first session?</h3>
            <p>
              {clubServicesEnabled
                ? "Open the member workspace to register and apply to Leeside. A parent or guardian registers a junior. Contact the club with any questions."
                : "Contact Leeside to arrange your first visit. A parent or guardian should enquire for a junior. Online registration and the configurable trial process are still being prepared."}
            </p>
            <a
              className="primary-link"
              href={clubServicesEnabled && features.applications !== false ? memberLink : enquiry}
            >
              {clubServicesEnabled && features.applications !== false ? "Open member workspace" : "Email the club"}
            </a>
            <small>
              {clubServicesEnabled
                ? "Registration and booking require sign-in; no payment is processed here."
                : "This opens your email app. No registration or reservation is submitted by this website."}
            </small>
          </Card>
        </section>

        <section className="section" id="faq">
          <SectionHeading eyebrow="Good to know" title="Questions, answered" />
          <div className="faq reveal">
            {faq.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="news section" id="news">
          <SectionHeading
            eyebrow="Club noticeboard"
            title="Latest from Leeside"
          />
          <div className="news-grid">
            {features.news !== false && <Card className="reveal">
              <Pill>Club news</Pill>
              <h3>News from the club</h3>
              <p>
                Read the existing club news archive while articles and
                photographs are being migrated.
              </p>
              <a href="/news">
                Read the club news →
              </a>
            </Card>}
            {features.calendar !== false && <Card className="reveal">
              <Pill>Club calendar</Pill>
              <h3>Events and competitions</h3>
              {upcomingEvents(now).length > 0 ? (
                <ul className="calendar-list">
                  {upcomingEvents(now).slice(0, 3).map((e) => (
                    <li key={e.id}>
                      <strong>{e.title}</strong>
                      <span>
                        {" "}
                        {new Date(e.startUtc).toLocaleDateString("en-IE", { timeZone: "Europe/Dublin", weekday: "short", day: "numeric", month: "short" })}
                        {", "}
                        {e.start.slice(11, 16)}
                        {e.venue ? ` · ${e.venue}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>
                  No one-off events are listed after today yet. Weekly training
                  is in the calendar; contact Leeside to confirm dates.
                </p>
              )}
              <div className="calendar-links">
                <a href="/calendar">Open the club calendar →</a>
                <a href={`webcal://${window.location.host}${CALENDAR_FEED}`}>
                  Subscribe on iPhone, iPad or Mac →
                </a>
                {features.eventArchive !== false && <a href="/events">Past events and archive →</a>}
              </div>
            </Card>}
          </div>
        </section>

        <section className="section" id="contact">
          <SectionHeading
            eyebrow="Contact and club information"
            title="Talk to Leeside"
          />
          <div className="news-grid">
            <Card className="reveal">
              <h3>Contact</h3>
              <p>{CLUB_CONTACT_DETAILS.address}.</p>
              <MapLinks />
              <p>
                <a href={`mailto:${CLUB_CONTACT_DETAILS.email}`}>{CLUB_CONTACT_DETAILS.email}</a>
              </p>
              <p>
                <a href={`tel:${CLUB_CONTACT_DETAILS.phone.replace(/[^+\d]/g, "")}`}>{CLUB_CONTACT_DETAILS.phoneLabel}</a>
              </p>
              <ul className="published-contacts">
                {CLUB_CONTACT_DETAILS.social.map((item) => (
                  <li key={item.label}>
                    <a href={item.url} target="_blank" rel="noopener noreferrer">{item.label} →</a>
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="reveal">
              <h3>Coaching team</h3>
              <ul className="published-contacts">
                {COACHING_TEAM.map((person) => (
                  <li key={person.name}>
                    <strong>{person.name}</strong>: {person.role}
                  </li>
                ))}
              </ul>
              <h3>Membership and prices</h3>
              <ul className="published-contacts">
                {priceList.map((item) => (
                  <li key={item.label}>
                    {item.label}: <strong>{item.price}</strong> {item.note}
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="reveal">
              <h3>Policies and safeguarding</h3>
              <p>
                Use the club’s existing policies page for published documents
                and safeguarding information. Updated contacts and privacy
                information will be managed by Leeside’s authorized team.
              </p>
              <a href="/policies">
                Open club policies →
              </a>
              <p>
                Please contact the club directly for the current safeguarding or
                privacy contact. This preview does not collect membership
                applications.
              </p>
            </Card>
          </div>
        </section>
      </main>

      <footer>
        <div className="tricolour" aria-hidden="true"><span /><span /><span /></div>
        <div>
          <strong>Leeside Table Tennis Club</strong>
          <span>James Kenneally Sports Hall · Hollyhill Lane · Cork · T23 W880</span>
          <span>Cork, Ireland</span>
          <a href={`mailto:${CLUB_CONTACT_DETAILS.email}`}>{CLUB_CONTACT_DETAILS.email}</a>
          <a href="tel:+353838307259">+353 (0)83 830 7259</a>
          {CLUB_CONTACT_DETAILS.social.map((item) => (
            <a key={item.label} href={item.url} target="_blank" rel="noopener noreferrer">{item.label}</a>
          ))}
        </div>
        <p>Club website powered by the independent TT Clubs platform.</p>
        <div className="corkbar" aria-hidden="true"><span /><span /></div>
      </footer>
    </div>
  );
}
