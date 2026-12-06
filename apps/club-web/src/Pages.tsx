import { NEWS, ABOUT_TEXT, ABOUT_SOURCE, POLICIES_TEXT, POLICIES_SOURCE } from "./content/wix-content";
import { visibleGroups } from "./site-nav";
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
          {visibleGroups(features).map((group) => {
            const current = group.items.some((item) => here(item.page.split("#")[0] || "/"));
            return group.items.length === 1 ? (
              <a key={group.label} href={group.items[0].page} aria-current={here(group.items[0].page.split("#")[0]) ? "page" : undefined}>
                {group.label}
              </a>
            ) : (
              <details key={group.label} className="menu-group" open={current || undefined}>
                <summary>{group.label}</summary>
                <div className="menu-panel">
                  {group.items.map((item) => (
                    <a key={item.label} href={item.page} aria-current={here(item.page.split("#")[0]) ? "page" : undefined}>
                      {item.label}
                    </a>
                  ))}
                </div>
              </details>
            );
          })}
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

export function AboutPage() {
  return (
    <PageShell title="About the club">
      {ABOUT_TEXT.map((p, i) => <p key={i}>{p}</p>)}
      <p className="source-note">Source: <a href={ABOUT_SOURCE} rel="noopener">{ABOUT_SOURCE}</a></p>
    </PageShell>
  );
}

export function PoliciesPage() {
  return (
    <PageShell title="Policies and codes of conduct">
      {POLICIES_TEXT.map((p, i) => <p key={i}>{p}</p>)}
      <p className="source-note">Source: <a href={POLICIES_SOURCE} rel="noopener">{POLICIES_SOURCE}</a>. The full Club Handbook is available to members from a committee member.</p>
    </PageShell>
  );
}
