import { publicShop } from "../_shared/domain/club-shop.ts";
import { load, service } from "../_shared/runtime.ts";
import { atomFeed } from "../_shared/domain/atom-feed.ts";
import { buildFeed } from "./calendar-feed.ts";
import { clubFeatures, featureEnabled, localDay, memberAppAddress, holidayClosed, withTimetableSessions } from "../_shared/domain/operations.ts";
import { defaultTimetable } from "../_shared/domain/timetable.ts";
import { IE_PUBLIC_HOLIDAYS } from "../_shared/domain/holidays.ts";
const xml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
/** Public holidays shown on the calendar: statutory dates for this year and next, with the club decision where one exists. */
function holidayList(state: { publicHolidays?: { date: string; name: string; decision: "pending" | "closed" | "open" }[] }) {
  const year = new Date().getUTCFullYear();
  const decided = new Map((state.publicHolidays ?? []).map((h) => [h.date, h]));
  const statutory = [year, year + 1].flatMap((y) => IE_PUBLIC_HOLIDAYS[String(y)] ?? []);
  const dates = new Map(statutory.map((h) => [h.date, h.name]));
  for (const h of decided.values()) if (!dates.has(h.date)) dates.set(h.date, h.name);
  return [...dates].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, name]) => ({
    date,
    name,
    decision: decided.get(date)?.decision ?? "closed",
  }));
}
export const server = Deno.serve({ port: Number(Deno.env.get('TTI_FUNCTION_PORT') ?? 8000) }, async (request) => {
  const headers = {
    "access-control-allow-origin": "*",
    "cache-control": "public, max-age=60",
    "content-type": "application/json",
  };
  if (request.method !== "GET")
    return new Response("Method not allowed", { status: 405, headers });
  try {
    const url = new URL(request.url);
    const join = url.searchParams.get("join");
    if (join) {
      if (!/^[a-zA-Z0-9-]{1,30}$/.test(join))
        throw new Error("Invalid join code");
      const { data, error } = await service().rpc("club_for_join", {
        p_code: join,
      });
      if (error || !data) throw new Error("Unknown club");
      return Response.json(data, { headers });
    }
    const club = url.searchParams.get("club") ?? "";
    if (!/^[a-f0-9-]{36}$/.test(club)) throw new Error("Invalid club");
    const state = withTimetableSessions(await load(club));
    const features = Object.fromEntries(clubFeatures.map((feature) => [feature, featureEnabled(state, feature)]));
    const photoId = url.searchParams.get("image");
    if (photoId) {
      const media = state.shop?.media.find(m => m.id === photoId);
      if (!featureEnabled(state, "shop") || !media || !/^[a-f0-9-]{36}$/.test(photoId) || media.path !== `${club}/${photoId}.jpg` || !state.shop?.products.some(p => p.published && p.imageIds.includes(photoId))) return new Response("Not available.", { status: 404, headers: { ...headers, "cache-control": "no-store" } });
      const { data, error } = await service().storage.from("club-shop-media").download(media.path);
      if (error || !data || data.size > 512000) return new Response("Not available.", { status: 404, headers: { ...headers, "cache-control": "no-store" } });
      return new Response(data, { headers: { ...headers, "content-type": "image/jpeg", "x-content-type-options": "nosniff", "cache-control": "no-store" } });
    }
    const format = url.searchParams.get("format");
    if (format === "shop") { if (!featureEnabled(state, "shop")) return Response.json({ error: "Not available." }, { status: 404, headers: { ...headers, "cache-control": "no-store" } }); return Response.json(publicShop(state.shop, true, Date.now()), { headers: { ...headers, "cache-control": "no-store" } }); }
    if ((format === "ics" && !features.calendar) || (["rss", "atom"].includes(format ?? "") && !features.news))
      return Response.json({ error: "This club feature is temporarily unavailable." }, { status: 404, headers: { ...headers, "cache-control": "no-store" } });
    const base =
      Deno.env.get("APP_URL") ??
      "https://table-tennis-ireland.ttclubsie.workers.dev";
    const pages = state.pages
      .filter((p) => p.published && features.news)
      .slice(-100)
      .map((p) => ({
        id: p.id,
        title: p.title,
        body: p.body,
        kind: p.kind,
        event: p.event,
      }));
    const pageTimes = (id: string) => {
      const changes = state.audit
        .filter(
          (entry) =>
            entry.action === "page" &&
            JSON.stringify(entry.changes.pages ?? "").includes(id),
        )
        .map((entry) => entry.at)
        .sort();
      return {
        published: changes[0] ?? "1970-01-01T00:00:00.000Z",
        updated: changes.at(-1) ?? "1970-01-01T00:00:00.000Z",
      };
    };
    const sessions = state.sessions
      .filter((s) => features.calendar && !s.cancelled && s.end > Date.now())
      .map((s) => ({ id: s.id, title: s.label, start: s.start, end: s.end, date: s.date, venue: s.venue ?? null }));
    const events = state.events
      .filter((e) => ((e.date < localDay(Date.now()) || e.state === "completed") ? features.eventArchive : features.calendar) &&
        ["published", "in_progress", "completed", "cancelled"].includes(
          e.state,
        ),
      )
      .map((e) => ({
        id: e.id,
        title: e.name,
        date: e.date,
        source: e.source,
        status: e.state,
      }));
    if (url.searchParams.get("format") === "rss")
      return new Response(
        `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${xml(state.name)}</title><link>${xml(base)}</link><description>Published club news and event invitations; RSS does not send email.</description>${pages.map((p) => `<item><guid isPermaLink="false">${xml(club + ":" + p.id)}</guid><title>${xml(p.title)}</title><description>${xml(p.body)}</description><link>${xml(base + "/#club-portal")}</link></item>`).join("")}</channel></rss>`,
        {
          headers: {
            ...headers,
            "content-type": "application/rss+xml; charset=utf-8",
          },
        },
      );
    if (url.searchParams.get("format") === "atom") {
      const entries = pages.map((page) => {
        const times = pageTimes(page.id);
        return {
          id: `tag:ttclubs.ie,2026:${club}:page:${page.id}`,
          title: page.title,
          summary: page.body,
          ...times,
          url: `${base}/#published-${encodeURIComponent(page.id)}`,
        };
      });
      const updated =
        entries.map((entry) => entry.updated).sort().at(-1) ??
        "1970-01-01T00:00:00.000Z";
      return new Response(
        atomFeed({
          id: `tag:ttclubs.ie,2026:${club}:published`,
          title: `${state.name} news`,
          updated,
          selfUrl: url.href,
          siteUrl: base,
          entries,
        }),
        {
          headers: {
            ...headers,
            "content-type": "application/atom+xml; charset=utf-8",
          },
        },
      );
    }
    if (url.searchParams.get("format") === "ics") {
      // Sessions, closures and events for subscribed calendars. See calendar-feed.ts for the design.
      const body = buildFeed({
        club,
        name: state.name,
        now: Date.now(),
        sessions: state.sessions
          .map((s) => ({ id: s.id, title: s.label, start: s.start, end: s.end, cancelled: s.cancelled || Boolean(holidayClosed(state, s.date)) || state.closures.some(c => c.active && c.start < s.end && c.end > s.start) })),
        closures: state.closures,
        events: events.map((e) => ({ id: e.id, title: e.title, date: e.date, status: e.status })),
      });
      return new Response(body, {
        headers: { ...headers, "content-type": "text/calendar; charset=utf-8" },
      });
    }
    return Response.json(
      {
        name: state.name,
        shop: featureEnabled(state, "shop") ? publicShop(state.shop, true, Date.now()) : undefined,
        appUrl: memberAppAddress(state) ?? base,
        features,
        memberAppUrl: memberAppAddress(state),
        tableBookingsEnabled: state.settings.tableBookingsEnabled !== false,
        // Regular training comes from the timetable, so it shows even before any dated session exists.
        // Reasons are internal and are not published.
        timetable: {
          weekly: (state.timetable ?? defaultTimetable()).weekly,
          overrides: (state.timetable ?? defaultTimetable()).overrides
            .filter((o) => o.active)
            .map(({ reason: _reason, ...o }) => o),
          // Every statutory Irish holiday for this year and next, closed unless the club has decided otherwise.
          holidays: holidayList(state),
        },
        plans: state.plans.filter((p) => p.active),
        closures: state.closures
          .filter(
            (c) =>
              c.active &&
              c.end > Date.now() &&
              c.start < Date.now() + 60 * 86400000,
          )
          .map((c) => ({ id: c.id, start: c.start, end: c.end, reason: c.reason })),
        pages,
        sessions,
        events,
        privacy: state.settings.privacy,
        safeguarding: state.settings.safeguarding,
        policy: state.settings.policy,
      },
      { headers: { ...headers, "cache-control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Published club content is not available." },
      { status: 404, headers },
    );
  }
});
