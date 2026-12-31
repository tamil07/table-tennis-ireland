import { NEWS, ABOUT_TEXT } from "./content/wix-content";
import { SiteMenu } from "./SiteMenu";
import { usePublishedClubStatus } from "@tti/ui";
import { memberWorkspaceLink, pilotClubId } from "@tti/domain";
import { useState } from "react";

const dateLabel = (iso: string | null) =>
  iso ? new Date(iso + "T12:00:00Z").toLocaleDateString("en-IE", { timeZone: "Europe/Dublin", day: "numeric", month: "long", year: "numeric" }) : "";

/** True when the visitor is on this page address (ignores a trailing slash). */
const here = (path: string) => typeof window !== "undefined" && window.location.pathname.replace(/\/+$/, "") === path.replace(/\/+$/, "");

export function PageShell({ title, children }: { title: string; children: React.ReactNode }) {
  const { features, memberAppUrl } = usePublishedClubStatus();
  const [menu, setMenu] = useState(false);
  return (
    <div className="club-site">
      <header className="club-header" onKeyDown={(event) => { if (event.key === "Escape") setMenu(false); }}>
        <a
          className="club-brand"
          href="/"
          aria-label="Leeside Table Tennis Club home"
        >
          <img className="club-logo" src="/icon-512.png" alt="" width={136} height={136} />
          <span className="sr-only">Leeside Table Tennis Club</span>
        </a>
        <nav id="page-menu" aria-label="Site pages" className={menu ? "is-open" : undefined}>
          <a href="/" aria-current={here("/") ? "page" : undefined}>Home</a>
          <SiteMenu features={features} hrefOf={(item) => item.page} markCurrent onNavigate={() => setMenu(false)} />
        </nav>
        <a className="text-link member-sign-in" href={memberAppUrl ? memberWorkspaceLink(memberAppUrl, pilotClubId) : "/#club-portal"}>Member sign-in</a>
        <button className="menu-toggle" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="page-menu" onClick={() => setMenu((open) => !open)}><span aria-hidden="true" className="menu-icon" /></button>
      </header>
      <div className="tricolour" aria-hidden="true"><span /><span /><span /></div>
      <main id="main" className="section">
        <p className="eyebrow">Leeside Table Tennis Club</p>
        <h1>{title}</h1>
        {children}
      </main>
      <footer>
        <div className="tricolour" aria-hidden="true"><span /><span /><span /></div>
        <div><strong>Leeside Table Tennis Club</strong><span>James Kenneally Sports Hall, Gurranabraher, Cork</span><span>Cork, Ireland</span></div>
        <div><a href="/">Back to the home page</a></div>
        <div className="corkbar" aria-hidden="true"><span /><span /></div>
      </footer>
    </div>
  );
}

const paragraphs = (text: string) => text.split("\n").filter(Boolean).map((p, i) => <p key={i}>{p}</p>);

export function NewsPostPage({ slug }: { slug: string }) {
  const post = NEWS.find((p) => p.slug === slug);
  if (!post) return <PageShell title="Post not found"><p>This post is not on the new site. <a href="/news">See all news</a>.</p></PageShell>;
  return (
    <PageShell title={post.title}>
      <p className="eyebrow">{dateLabel(post.published)}{post.author ? ` · ${post.author}` : ""}</p>
      {post.images.map((src, i) => (
        <img key={i} src={src} alt={post.title} loading="lazy" style={{ maxWidth: "100%", height: "auto" }} />
      ))}
      {paragraphs(post.body || post.summary)}
      <p><a href="/news">All news</a></p>
    </PageShell>
  );
}

const dublinDate = (value: string) =>
  new Date(value + ":00Z").toLocaleDateString("en-IE", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });

const dublinTime = (value: string) => value.slice(11, 16);


const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
/** A heading is a short line without a full stop. Bullet lines start with "- ". */
const isHeading = (line: string, next?: string) => line.length <= 70 && !/[.!?]$/.test(line) && !line.startsWith("- ") && next !== undefined;

/** Lays out plain policy or About text: headings, bullet lists and paragraphs, with a contents list when asked. */
export function ArticleBody({ lines, contents = false }: { lines: string[]; contents?: boolean }) {
  const blocks: ({ type: "h" | "p"; text: string } | { type: "ul"; items: string[] })[] = [];
  lines.forEach((line, i) => {
    if (line.startsWith("- ")) {
      const last = blocks[blocks.length - 1];
      if (last && last.type === "ul") last.items.push(line.slice(2));
      else blocks.push({ type: "ul", items: [line.slice(2)] });
    } else if (isHeading(line, lines[i + 1])) {
      blocks.push({ type: "h", text: line });
    } else {
      blocks.push({ type: "p", text: line });
    }
  });
  const headings = blocks.flatMap((b) => (b.type === "h" ? [b.text] : []));
  return (
    <div className="article">
      {contents && headings.length > 1 && (
        <nav className="article-contents" aria-label="On this page">
          <p className="eyebrow">On this page</p>
          <ul>
            {headings.map((h) => (
              <li key={h}>
                <a href={`#${slug(h)}`}>{h}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {blocks.map((b, i) => {
        if (b.type === "h") return <h2 key={i} id={slug(b.text)}>{b.text}</h2>;
        if (b.type === "ul") return <ul key={i} className="article-list">{b.items.map((item, j) => <li key={j}>{item}</li>)}</ul>;
        return <p key={i}>{b.text}</p>;
      })}
    </div>
  );
}

export function AboutPage() {
  return (
    <PageShell title="About the club">
      <ArticleBody lines={ABOUT_TEXT.filter(line => !line.includes("€") && line !== "Flexible Membership Options:")} />
      <p>Current membership types and prices are <a href="/#membership">published by management</a>.</p>
    </PageShell>
  );
}

export function PoliciesPage() {
  const { data, status } = usePublishedClubStatus();
  return <PageShell title="Policies and codes of conduct">
    {status !== "ready" ? <p role="status">{status === "loading" ? "Loading published policies…" : "Current published policies are unavailable. Please contact the club."}</p> : <>
      {data?.policy.trim() ? <ArticleBody lines={data.policy.split("\n").filter(Boolean)} contents /> : <p role="status">Management has not published the current club policy yet. Please contact the club before applying.</p>}
      <h2>Privacy contact</h2><p>{data?.privacy || "Not configured by management"}</p>
      <h2>Safeguarding contact</h2><p>{data?.safeguarding || "Not configured by management"}</p>
    </>}
    <p className="source-note">The full Club Handbook is available to members from a committee member.</p>
  </PageShell>;
}
