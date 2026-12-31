import { useEffect, useState } from "react";
import { pilotClubId } from "@tti/domain";
import type { ClubFeature } from "@tti/domain";
import { liveMode } from "./club-client";
import { parsePublicClub, formatPublicPrice, type PublicClubData } from "./public-club-data";
// Home, routing, auth and published content share overlapping refreshes. Collapse
// those requests without retaining a cached feature decision across minute polls.
let publicRequest: { url: string; at: number; value: Promise<Published> } | undefined;
function fetchPublished(url: string) {
  if (!publicRequest || publicRequest.url !== url || Date.now() - publicRequest.at > 1000) {
    publicRequest = { url, at: Date.now(), value: fetch(url, { cache: "no-store" }).then((response) => {
      if (!response.ok) throw new Error("Published club unavailable");
      return response.json().then(parsePublicClub);
    }) };
  }
  return publicRequest.value;
}
type Published = PublicClubData;
export function ClubPublished() {
  const [published, setPublished] = useState<Published | null>(null),
    [error, setError] = useState("");
  const env = (import.meta as ImportMeta & { env: Record<string, string> }).env;
  const url = `${env.VITE_SUPABASE_URL}/functions/v1/club-public?club=${pilotClubId}`;
  useEffect(() => {
    if (!liveMode) return;
    const link = document.createElement("link");
    link.id = "club-atom-feed";
    link.rel = "alternate";
    link.type = "application/atom+xml";
    link.title = "Leeside Table Tennis Club news";
    link.href = `${url}&format=atom`;
    document.head.append(link);
    return () => link.remove();
  }, [url]);
  useEffect(() => {
    if (!liveMode) return;
    let active = true;
    const load = async () => {
      try {
        const data = await fetchPublished(url);
        if (active) {
          setPublished(data);
          setError("");
        }
      } catch {
        if (active)
          setError(
            "Current published updates are unavailable. Please contact the club.",
          );
      }
    };
    void load();
    const timer = setInterval(() => void load(), 60000);
    const refresh = () => { void load(); };
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, []);
  if (!liveMode) return null;
  return (
    <section className="club-ops" id="published">
      <h2>Published by Leeside</h2>
      {error && <p role="status">{error}</p>}
      {published && !error && (
        <>
          <div className="ops-grid">
            {published.pages.map((p) => (
              <article key={p.id} id={`published-${p.id}`}>
                <h3>{p.title}</h3>
                <p style={{ whiteSpace: "pre-wrap" }}>{p.body}</p>
                {p.event && (
                  <a
                    href={`${published.appUrl}/#club=${pilotClubId}&view=matches&event=${encodeURIComponent(p.event)}`}
                  >
                    Open event / add your result →
                  </a>
                )}
              </article>
            ))}
            <article>
              <h3>Current membership types</h3>
              {!published.plans.length && <p>Membership types have not been published yet.</p>}
              {published.plans.map((p) => (
                <p key={p.id}>
                  <strong>{p.name}</strong>: {formatPublicPrice(p.price)} ·{" "}
                  {p.months} months · {p.entitlement}
                </p>
              ))}
            </article>
            <article>
              <h3>Events</h3>
              {published.events.map((e) => (
                <p key={e.id}>
                  {e.title} · {e.date} · {e.status} ·{" "}
                  <a
                    href={`${published.appUrl}/#club=${pilotClubId}&view=matches&event=${encodeURIComponent(e.id)}`}
                  >
                    Open event
                  </a>
                </p>
              ))}
              <a href={`${url}&format=rss`}>News RSS feed</a> ·{" "}
              <a href={`${url}&format=atom`}>News Atom feed</a> ·{" "}
              <a href={`${url}&format=ics`}>Subscribe to calendar</a>
            </article>
          </div>
          <section className="published-contacts" aria-label="Privacy and safeguarding contacts">
            <p>
              <strong>Privacy contact:</strong> {published.privacy || "Not yet published"}
            </p>
            <p>
              <strong>Safeguarding contact:</strong> {published.safeguarding || "Not yet published"}
            </p>
            <p>
              <a href="/policies">Read the club's policies →</a>
            </p>
          </section>
        </>
      )}
    </section>
  );
}

export type ClosureItem = { id: string; start: number; end: number; reason: string };
const dublinDay = (ms: number) =>
  new Date(ms).toLocaleDateString("en-IE", { timeZone: "Europe/Dublin", day: "numeric", month: "long" });
export function usePublishedClubStatus() {
  const [data, setData] = useState<PublicClubData | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">(liveMode ? "loading" : "unavailable");
  const [items, setItems] = useState<ClosureItem[]>([]);
  const [tableBookingsEnabled, setTableBookingsEnabled] = useState<boolean | null>(null);
  const [features, setFeatures] = useState<Partial<Record<ClubFeature, boolean>>>({});
  const [memberAppUrl, setMemberAppUrl] = useState<string | null>(null);
  const env = (import.meta as ImportMeta & { env: Record<string, string> }).env;
  const url = `${env.VITE_SUPABASE_URL}/functions/v1/club-public?club=${pilotClubId}`;
  useEffect(() => {
    if (!liveMode) return;
    let active = true;
    const load = async () => {
      try {
        const data = await fetchPublished(url);
        if (active) {
          setData(data);
          setStatus("ready");
          setItems(data.closures);
          setTableBookingsEnabled(typeof data.tableBookingsEnabled === "boolean" ? data.tableBookingsEnabled : null);
          setFeatures((data.features ?? {}) as Partial<Record<ClubFeature, boolean>>);
          let address: string | null = null;
          try {
            const parsed = new URL(String(data.memberAppUrl));
            if (parsed.protocol === "https:" && !parsed.username && !parsed.password && parsed.pathname === "/" && !parsed.search && !parsed.hash) address = parsed.origin;
          } catch { /* Older/unconfigured backend retains the embedded workspace. */ }
          setMemberAppUrl(address);
        }
      } catch {
        if (active) setStatus("unavailable");
      }
    };
    void load();
    const timer = setInterval(() => void load(), 60000);
    const refresh = () => { void load(); };
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, []);
  return { data, status, closures: items, tableBookingsEnabled, features, memberAppUrl };
}
export function usePublishedClosures() {
  return usePublishedClubStatus().closures;
}
/** Upcoming closures from the public feed, shown on the home page. Renders nothing when there are none. */
export function ClosureNotice({ items }: { items: ClosureItem[] }) {
  if (!liveMode || items.length === 0) return null;
  const lines = items.map((c) => {
    const last = c.end - 1;
    const range = dublinDay(c.start) === dublinDay(last) ? dublinDay(c.start) : `${dublinDay(c.start)} – ${dublinDay(last)}`;
    return { id: c.id, reason: c.reason, range, text: `${c.reason}, ${range}` };
  });
  const link = typeof window !== "undefined" ? `${window.location.origin}/#closures` : "";
  const message = `Leeside Table Tennis Club: closed for ${lines.map((l) => l.text).join("; ")}. ${link}`.trim();
  const enc = encodeURIComponent;
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  return (
    <section className="closure-notice" id="closures" aria-labelledby="closures-heading">
      <h2 id="closures-heading">Closures</h2>
      <ul>
        {lines.map((l) => (
          <li key={l.id}>
            <strong>Closed: {l.reason}</strong>, {l.range}
          </li>
        ))}
      </ul>
      <div className="closure-share" role="group" aria-label="Share this closure">
        <a href={`https://wa.me/?text=${enc(message)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${enc(link)}`} target="_blank" rel="noopener noreferrer">Facebook</a>
        <a href={`https://x.com/intent/post?text=${enc(message)}`} target="_blank" rel="noopener noreferrer">X</a>
        <button type="button" onClick={() => void navigator.clipboard?.writeText(message)}>Copy for Instagram</button>
        {canShare && (
          <button type="button" onClick={() => void navigator.share({ title: "Leeside closure", text: message, url: link }).catch(() => undefined)}>
            Share…
          </button>
        )}
      </div>
    </section>
  );
}
